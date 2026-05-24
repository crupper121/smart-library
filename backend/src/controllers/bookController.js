// backend/src/controllers/bookController.js
const pool = require("../../config/db");
const {validationResult} = require("express-validator");

exports.getAll = async (req, res) => {
  const {page = 1, limit = 20, search = "", category} = req.query;
  const offset = (page - 1) * limit;
  // include whether current user has an active borrow for each book
  // use a subquery to fetch an active borrow id if it exists for this user
  const userId = req.user?.id || null;
  let sql = `SELECT b.*, c.name AS category, (
    SELECT id FROM borrows br WHERE br.book_id = b.id AND br.user_id = ? AND br.status = 'borrowed' LIMIT 1
  ) AS borrow_id, (
    SELECT rating FROM ratings r WHERE r.book_id = b.id AND r.user_id = ? LIMIT 1
  ) AS rating
  FROM books b LEFT JOIN categories c ON b.category_id=c.id WHERE 1`;
  const params = [userId, userId];

  if (search) {
    sql += " AND (b.title LIKE ? OR b.author LIKE ?)";
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    sql += " AND c.name = ?";
    params.push(category);
  }
  sql += " ORDER BY b.id DESC LIMIT ? OFFSET ?";
  params.push(parseInt(limit), offset);

  try {
    const [rows] = await pool.execute(sql, params);
    // map borrow_id to boolean flag for frontend convenience
    const mapped = rows.map((r) => ({...r, is_borrowed: !!r.borrow_id}));
    res.json(mapped);
  } catch (err) {
    console.error(err);
    res.status(500).json({message: "Error fetching books"});
  }
};

exports.getOne = async (req, res) => {
  try {
    const [rows] = await pool.execute("SELECT * FROM books WHERE id=?", [req.params.id]);
    if (!rows.length) return res.status(404).json({message: "Book not found"});
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({message: "Error fetching book"});
  }
};

exports.create = async (req, res) => {
  const {title, author, isbn, cover_image_l, publication_year, total_copies, category_id} = req.body;
  try {
    const sql = `INSERT INTO books (title,author,isbn,cover_image_l,publication_year,total_copies,available_copies,category_id) VALUES (?,?,?,?,?,?,?,?)`;
    const [result] = await pool.execute(sql, [title, author, isbn, cover_image_l || null, publication_year, total_copies, total_copies, category_id]);
    res.status(201).json({id: result.insertId});
  } catch (err) {
    res.status(500).json({message: "Error creating book"});
  }
};

exports.update = async (req, res) => {
  const {title, author, isbn, cover_image_l, publication_year, total_copies, category_id} = req.body;
  try {
    const sql = `UPDATE books SET title=?, author=?, isbn=?, cover_image_l=?, publication_year=?, total_copies=?, category_id=? WHERE id=?`;
    await pool.execute(sql, [title, author, isbn, cover_image_l || null, publication_year, total_copies, category_id, req.params.id]);
    res.json({message: "Book updated"});
  } catch (err) {
    res.status(500).json({message: "Error updating book"});
  }
};

exports.remove = async (req, res) => {
  try {
    await pool.execute("DELETE FROM books WHERE id=?", [req.params.id]);
    res.json({message: "Book deleted"});
  } catch (err) {
    res.status(500).json({message: "Error deleting book"});
  }
};

exports.rateBook = async (req, res) => {
  const { rating } = req.body;
  const book_id = req.params.id;
  const user_id = req.user.id;
  try {
    const [[existing]] = await pool.execute('SELECT * FROM ratings WHERE user_id=? AND book_id=?', [user_id, book_id]);
    if (existing) {
      await pool.execute('UPDATE ratings SET rating=? WHERE user_id=? AND book_id=?', [rating, user_id, book_id]);
    } else {
      await pool.execute('INSERT INTO ratings (user_id, book_id, rating) VALUES (?,?,?)', [user_id, book_id, rating]);
    }
    res.json({ message: 'Rating updated successfully' });
  } catch (err) {
    console.error('Error rating book:', err);
    res.status(500).json({ message: 'Error rating book' });
  }
};
