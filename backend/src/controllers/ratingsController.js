// backend/src/controllers/ratingsController.js
const pool = require("../../config/db");

// POST /ratings - create or update a rating for a book by the authenticated user
exports.rateBook = async (req, res) => {
  const userId = req.user.id;
  const {book_id, rating} = req.body;

  if (!book_id || !rating) {
    return res.status(400).json({message: "book_id and rating are required"});
  }

  const r = parseInt(rating, 10);
  if (isNaN(r) || r < 1 || r > 10) {
    return res.status(400).json({message: "rating must be an integer between 1 and 10"});
  }

  try {
    const sql = `INSERT INTO ratings (user_id, book_id, rating) VALUES (?, ?, ?) 
                 ON DUPLICATE KEY UPDATE rating = VALUES(rating), created_at = NOW()`;
    await pool.execute(sql, [userId, book_id, r]);

    res.json({message: "Rating saved"});
  } catch (err) {
    console.error("Error saving rating", err);
    res.status(500).json({message: "Error saving rating"});
  }
};

// Optionally, GET /ratings/my to fetch current user's ratings
exports.myRatings = async (req, res) => {
  const userId = req.user.id;
  try {
    const [rows] = await pool.execute(`SELECT r.id, r.book_id, r.rating, b.title, b.isbn FROM ratings r JOIN books b ON r.book_id = b.id WHERE r.user_id = ?`, [userId]);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({message: "Error fetching ratings"});
  }
};
