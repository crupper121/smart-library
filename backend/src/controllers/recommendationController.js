// backend/src/controllers/recommendationController.js
const {execFile} = require("child_process");
const path = require("path");
const pool = require("../../config/db");

exports.getRecommendations = (req, res) => {
  const userId = req.params.userId;
  const scriptPath = path.resolve(__dirname, "../../../ml/recommendation.py");

  // Use 'python' or 'python3' depending on your system
  execFile(
    "python",
    [scriptPath, "--user-id", userId],
    {maxBuffer: 10 * 1024 * 1024}, // 10MB buffer for large output
    async (err, stdout, stderr) => {
      if (err) {
        console.error("Recommendation Error:", err, stderr);
        return res.status(500).json({
          error: "Recommendation engine failed",
          message: stderr || err.message,
        });
      }

      try {
        const result = JSON.parse(stdout);

        // If there's an error in the result, return it
        if (result.error) {
          return res.status(400).json(result);
        }

        // If there are recommendations, enrich them with book details
        if (result.recommendations && result.recommendations.length > 0) {
          try {
            // normalize ISBNs (trim, string) to improve matching with DB
            const isbnListRaw = result.recommendations.map((r) => (r.isbn || "").toString().trim());
            const isbnList = Array.from(new Set(isbnListRaw)); // unique

            console.log(`🔍 Recommendation enrichment: attempting to match ${isbnList.length} ISBNs`);
            console.log(`📚 ISBNs to match: ${isbnList.slice(0, 5).join(", ")}${isbnList.length > 5 ? "..." : ""}`);

            if (isbnList.length > 0) {
              const placeholders = isbnList.map(() => "?").join(",");

              // Query 1: Get book details by ISBN (with debugging)
              const bookQuery = `
                SELECT id, title, author, isbn, cover_image_l, category_id, available_copies 
                FROM books 
                WHERE isbn IN (${placeholders})
              `;
              const [books] = await pool.execute(bookQuery, isbnList);
              const bookMap = {};
              const bookIds = [];
              books.forEach((b) => {
                bookMap[(b.isbn || "").toString().trim()] = b;
                if (b.id) bookIds.push(b.id);
              });
              console.log(`✅ Found ${books.length} books matching ISBNs in database`);
              if (books.length === 0) {
                console.log(`⚠️ No books found. Trying alternate ISBN formats...`);
                // Try matching last 10 digits (ISBN-10 vs ISBN-13 mismatch)
                const bookQueryAlt = `
                  SELECT id, title, author, isbn, cover_image_l, category_id, available_copies 
                  FROM books 
                  WHERE RIGHT(isbn, 10) IN (${placeholders})
                `;
                const [booksAlt] = await pool.execute(
                  bookQueryAlt,
                  isbnList.map((isbn) => isbn.slice(-10)),
                );
                booksAlt.forEach((b) => {
                  bookMap[(b.isbn || "").toString().trim()] = b;
                  if (b.id) bookIds.push(b.id);
                });
                console.log(`✅ Found ${booksAlt.length} books with alternate ISBN matching`);
              }

              // Enrich recommendations and preserve original order
              result.recommendations = result.recommendations.map((rec) => {
                const key = (rec.isbn || "").toString().trim();
                const b = bookMap[key];
                return {
                  ...rec,
                  book_id: b?.id,
                  title: b?.title || `ISBN: ${rec.isbn}`,
                  author: b?.author || "Unknown",
                  cover_image_l: b?.cover_image_l || null,
                  available_copies: b?.available_copies || 0,
                };
              });
            }
          } catch (dbErr) {
            console.error("Error enriching recommendations:", dbErr);
            // Still return recommendations even if enrichment fails
          }
        }

        res.json(result);
      } catch (parseErr) {
        console.error("Error parsing recommendations:", parseErr, "stdout:", stdout);
        res.status(500).json({error: "Error parsing recommendations", details: parseErr.message});
      }
    },
  );
};
