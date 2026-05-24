import pandas as pd
import numpy as np
import pickle
import os
import mysql.connector
from scipy.sparse import csr_matrix
from sklearn.metrics.pairwise import cosine_similarity
from pathlib import Path

# Database config
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME", "smart_library"),
}

print("🔄 Training item-based collaborative filtering model...")

# 1. Load CSV ratings and books data
print("\n📖 Loading CSV data...")
try:
    # Load with manual handling of quoted columns
    ratings_df = pd.read_csv(
        "books_data/ratings.csv", encoding="latin-1", on_bad_lines="skip", sep=";"
    )
    books_df = pd.read_csv(
        "books_data/books.csv", encoding="latin-1", on_bad_lines="skip", sep=";"
    )

    # Get first row to see column names
    if len(ratings_df.columns) == 1 and ";" in str(ratings_df.columns[0]):
        # Re-read with correct handling
        print("  Re-parsing with quote handling...")
        ratings_df = pd.read_csv(
            "books_data/ratings.csv", encoding="latin-1", on_bad_lines="skip", sep=";"
        )
        books_df = pd.read_csv(
            "books_data/books.csv", encoding="latin-1", on_bad_lines="skip", sep=";"
        )

    print(f"  Ratings shape: {ratings_df.shape}")
    print(f"  Books shape: {books_df.shape}")
    print(f"  Ratings columns: {list(ratings_df.columns)[:3]}...")
    print(f"  Books columns: {list(books_df.columns)[:3]}...")

    # Standardize column names by removing quotes and spaces
    ratings_df.columns = ratings_df.columns.str.strip().str.strip("'").str.lower()
    books_df.columns = books_df.columns.str.strip().str.strip("'").str.lower()

    print(f"  Cleaned ratings columns: {list(ratings_df.columns)}")
    print(f"  Cleaned books columns: {list(books_df.columns)}")

except Exception as e:
    print(f"  ERROR loading CSV: {e}")
    import traceback

    traceback.print_exc()
    exit(1)

# 2. Get database ISBNs
print("\n🗄️  Fetching database ISBNs...")
try:
    conn = mysql.connector.connect(**DB_CONFIG)
    cursor = conn.cursor()
    cursor.execute("SELECT DISTINCT isbn FROM books WHERE isbn IS NOT NULL")
    db_isbns = set(str(isbn[0]).strip() for isbn in cursor.fetchall())
    cursor.close()
    conn.close()
    print(f"  Found {len(db_isbns)} ISBNs in database")
except Exception as e:
    print(f"  ERROR: {e}")
    db_isbns = set()

# 3. Find ISBN column in books_df
print("\n🔍 Finding ISBN column...")
isbn_col = None
for col in books_df.columns:
    if "isbn" in col:
        isbn_col = col
        print(f"  Found ISBN column: '{isbn_col}'")
        break

if isbn_col is None:
    print("  ERROR: Could not find ISBN column!")
    print(f"  Available columns: {books_df.columns.tolist()}")
    exit(1)

# 4. Find user/isbn/rating columns in ratings_df
print("\n🔍 Finding rating columns...")
user_col = None
isbn_col_rating = None
rating_col = None

for col in ratings_df.columns:
    if "user" in col:
        user_col = col
    elif "isbn" in col and isbn_col_rating is None:
        isbn_col_rating = col
    elif "rating" in col or "book-rating" in col:
        rating_col = col

print(f"  User column: {user_col}")
print(f"  ISBN column: {isbn_col_rating}")
print(f"  Rating column: {rating_col}")

if None in [user_col, isbn_col_rating, rating_col]:
    print("  ERROR: Could not find all required columns!")
    exit(1)

# 5. Filter to database ISBNs
print("\n✂️  Filtering to database ISBNs...")
book_isbns_csv = set(ratings_df[isbn_col_rating].dropna().unique())
filtered_isbns = book_isbns_csv & db_isbns
print(f"  CSV ISBNs: {len(book_isbns_csv)}")
print(f"  Database ISBNs: {len(db_isbns)}")
print(f"  Matching ISBNs: {len(filtered_isbns)}")

ratings_df = ratings_df[ratings_df[isbn_col_rating].isin(filtered_isbns)]
print(f"  Filtered ratings: {len(ratings_df)}")

# 6. Clean ratings
print("\n🧹 Cleaning data...")
ratings_df = ratings_df[(ratings_df[rating_col] > 0) & (ratings_df[rating_col] <= 10)]
print(f"  Valid ratings: {len(ratings_df)}")

# 7. Get active users
print(f"  Unique users: {ratings_df[user_col].nunique()}")
print(f"  Final ratings: {len(ratings_df)}")

# 8. Build sparse matrix
print("\n🔨 Building item-item similarity matrix...")
unique_isbns = sorted(ratings_df[isbn_col_rating].unique())
print(f"  Items (ISBNs): {len(unique_isbns)}")

isbn_to_idx = {isbn: i for i, isbn in enumerate(unique_isbns)}
user_ids = sorted(ratings_df[user_col].unique())
user_to_idx = {uid: i for i, uid in enumerate(user_ids)}

row = [user_to_idx[uid] for uid in ratings_df[user_col]]
col = [isbn_to_idx[isbn] for isbn in ratings_df[isbn_col_rating]]
data = ratings_df[rating_col].values

ratings_matrix = csr_matrix(
    (data, (row, col)), shape=(len(user_to_idx), len(isbn_to_idx)), dtype=np.float32
)

print(f"  Matrix shape: {ratings_matrix.shape}")
print(
    f"  Sparsity: {(1 - ratings_matrix.nnz / (ratings_matrix.shape[0] * ratings_matrix.shape[1])) * 100:.2f}%"
)

# 9. Calculate similarity
print("\n⚡ Computing item-item similarity...")
similarity = cosine_similarity(ratings_matrix.T, dense_output=False)
print(f"  Similarity shape: {similarity.shape}")
print(
    f"  Sparsity: {(1 - similarity.nnz / (similarity.shape[0] * similarity.shape[1])) * 100:.2f}%"
)

# 10. Save model
print("\n💾 Saving model...")
MODEL_DIR = Path(__file__).parent
MODEL_DIR.mkdir(exist_ok=True)

with open(MODEL_DIR / "item_similarity.pkl", "wb") as f:
    pickle.dump(similarity, f)
print(f"  ✓ Saved item_similarity.pkl ({similarity.data.nbytes / 1024 / 1024:.1f} MB)")

with open(MODEL_DIR / "isbns.pkl", "wb") as f:
    pickle.dump(unique_isbns, f)
print(f"  ✓ Saved isbns.pkl ({len(unique_isbns)} ISBNs)")

print("\n✅ Training complete!")
print(
    f"Model has {len(unique_isbns)} items from database, {len(user_ids)} unique users"
)
