// backend/src/controllers/borrowController.js
const pool = require("../../config/db");

exports.borrow = async (req, res) => {
  const {book_id} = req.body;
  const user_id = req.user.id;
  try {
    const [[book]] = await pool.execute("SELECT available_copies FROM books WHERE id=?", [book_id]);
    if (!book || book.available_copies < 1) return res.status(400).json({message: "Book not available"});

    const due_date = new Date();
    due_date.setDate(due_date.getDate() + 14);

    await pool.execute("INSERT INTO borrows (user_id, book_id, due_date) VALUES (?,?,?)", [user_id, book_id, due_date]);
    await pool.execute("UPDATE books SET available_copies = available_copies - 1 WHERE id=?", [book_id]);

    res.status(201).json({message: "Book borrowed successfully", due_date});
  } catch (err) {
    res.status(500).json({message: "Error borrowing book"});
  }
};

exports.return = async (req, res) => {
  const borrow_id = req.params.id;
  try {
    const [[borrow]] = await pool.execute('SELECT book_id FROM borrows WHERE id=? AND status="borrowed"', [borrow_id]);
    if (!borrow) return res.status(404).json({message: "Borrow record not found"});

    await pool.execute('UPDATE borrows SET status="returned", return_date=CURDATE() WHERE id=?', [borrow_id]);
    await pool.execute("UPDATE books SET available_copies = available_copies + 1 WHERE id=?", [borrow.book_id]);

    res.json({message: "Book returned successfully"});
  } catch (err) {
    res.status(500).json({message: "Error returning book"});
  }
};

exports.myHistory = async (req, res) => {
  try {
    const [rows] = await pool.execute(
      `SELECT b.id AS book_id, b.title, b.cover_image_l, 
              br.id AS borrow_id, br.borrow_date, br.due_date, br.return_date, br.status, 
              r.rating 
       FROM books b
       LEFT JOIN borrows br ON br.book_id = b.id AND br.user_id = ?
       LEFT JOIN ratings r ON r.book_id = b.id AND r.user_id = ?
       WHERE br.id IS NOT NULL OR r.id IS NOT NULL
       ORDER BY COALESCE(br.borrow_date, r.created_at) DESC`,
      [req.user.id, req.user.id],
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({message: "Error fetching history"});
  }
};
