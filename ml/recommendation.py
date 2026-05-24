import argparse
import pickle
import numpy as np
import json
import sys
import mysql.connector
from pathlib import Path
import os

# Config
MODEL_DIR = Path(__file__).parent
SIM_PATH = MODEL_DIR / "item_similarity.pkl"
IDS_PATH = MODEL_DIR / "isbns.pkl"

# Database config (read from environment or use defaults)
DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME", "smart_library"),
}


def get_recommendations(user_id, num_recs=5):
    """
    Generate personalized recommendations for a user using collaborative filtering.

    Args:
        user_id: The user ID to generate recommendations for
        num_recs: Number of recommendations to return (default 5)

    Returns:
        Dictionary with recommendations and metadata
    """

    # 1. Load the trained model files
    if not SIM_PATH.exists() or not IDS_PATH.exists():
        return {
            "error": "Model not trained. Run train_model.py first.",
            "type": "error",
        }

    try:
        with open(SIM_PATH, "rb") as f:
            similarity = pickle.load(f)
        with open(IDS_PATH, "rb") as f:
            isbns = pickle.load(f)
        print(f"✓ Loaded model: {len(isbns)} books", file=sys.stderr)
    except Exception as e:
        return {"error": f"Failed to load model files: {str(e)}", "type": "error"}

    # 2. Connect to MySQL to get user ratings
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        cursor = conn.cursor(dictionary=True)

        # Get user's ISBN ratings from the database
        query = """
            SELECT b.isbn, r.rating 
            FROM ratings r 
            JOIN books b ON r.book_id = b.id 
            WHERE r.user_id = %s AND b.isbn IS NOT NULL
        """
        cursor.execute(query, (user_id,))
        user_ratings = cursor.fetchall()
        cursor.close()
        conn.close()

        print(f"✓ User {user_id} has {len(user_ratings)} ratings", file=sys.stderr)

    except mysql.connector.Error as e:
        return {"error": f"Database connection failed: {str(e)}", "type": "error"}
    except Exception as e:
        return {"error": f"Database error: {str(e)}", "type": "error"}

    # If no ratings, return trending recommendations
    if not user_ratings:
        return {
            "type": "trending",
            "recommendations": [],
            "message": "User has no ratings. Start rating books to get personalized recommendations.",
        }

    # 3. Build user rating vector aligned with ISBNs in the model
    user_vec = np.zeros(len(isbns))
    rated_isbns = set()

    for r in user_ratings:
        isbn = r["isbn"]
        if isbn is None:
            continue
        if isbn in isbns:
            idx = isbns.index(isbn)
            user_vec[idx] = r["rating"]
            rated_isbns.add(isbn)

    print(f"✓ Built vector: {len(rated_isbns)} known books", file=sys.stderr)

    # 4. Calculate similarity scores (user-book affinity)
    scores = similarity.dot(user_vec)

    print(
        f"✓ Computed scores (max: {scores.max():.4f}, min: {scores.min():.4f})",
        file=sys.stderr,
    )

    # 5. Exclude already rated books
    for i, isbn in enumerate(isbns):
        if isbn in rated_isbns:
            scores[i] = -1  # Mark as already seen

    # 6. Get top K recommendations
    top_indices = np.argsort(scores)[::-1][: num_recs * 2]  # Get more to filter

    results = []
    for idx in top_indices:
        if scores[idx] > 0 and len(results) < num_recs:
            results.append(
                {
                    "isbn": str(isbns[idx]),
                    "score": round(float(scores[idx]), 4),
                    "confidence": min(
                        round(float(scores[idx]) / (scores.max() or 1) * 100, 1), 100
                    ),
                }
            )

    print(f"✓ Generated {len(results)} raw recommendations", file=sys.stderr)

    # 7. Filter recommendations to only include ISBNs that exist in database
    if len(results) > 0:
        try:
            db_conn = mysql.connector.connect(**DB_CONFIG)
            filtered_results = []
            for rec in results:
                isbn = rec["isbn"]
                # Check if ISBN exists in database
                db_cursor = db_conn.cursor(dictionary=True)
                db_cursor.execute(
                    "SELECT id FROM books WHERE isbn = %s LIMIT 1", (isbn,)
                )
                book = db_cursor.fetchone()
                db_cursor.close()
                if book:
                    filtered_results.append(rec)
            results = filtered_results
            db_conn.close()
            print(
                f"✓ Filtered to {len(results)} recommendations (only books in catalog)",
                file=sys.stderr,
            )
        except Exception as e:
            print(f"⚠ Database filter error: {e}", file=sys.stderr)
            # Continue with unfiltered results if filtering fails

    print(f"✓ Final recommendations: {len(results)}", file=sys.stderr)

    return {
        "type": "personalized",
        "recommendations": results,
        "total_recommendations": len(results),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Get book recommendations for a user")
    parser.add_argument("--user-id", type=int, required=True, help="User ID")
    parser.add_argument("--num", type=int, default=5, help="Number of recommendations")
    args = parser.parse_args()

    try:
        recs = get_recommendations(args.user_id, args.num)
        # Output as JSON for the backend to parse
        print(json.dumps(recs))
    except Exception as e:
        print(json.dumps({"error": str(e), "type": "error"}))
        sys.exit(1)
