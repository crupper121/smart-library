// backend/src/controllers/analyticsController.js
const pool = require("../../config/db");

exports.dashboard = async (req, res) => {
  try {
    const [[{total_books}]] = await pool.query("SELECT COUNT(*) as total_books FROM books");
    const [[{total_users}]] = await pool.query('SELECT COUNT(*) as total_users FROM users WHERE role = "student"');
    const [[{active_borrows}]] = await pool.query('SELECT COUNT(*) as active_borrows FROM borrows WHERE status="borrowed"');
    const [[{overdue_borrows}]] = await pool.query(`
      SELECT COUNT(*) as overdue_borrows FROM borrows 
      WHERE status="borrowed" AND due_date < CURDATE()
    `);

    res.json({
      total_books,
      total_users,
      active_borrows,
      overdue_borrows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({message: "Error fetching dashboard data"});
  }
};

exports.mostBorrowed = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT bk.title, COUNT(b.id) as times_borrowed, bk.author, bk.isbn
      FROM borrows b 
      JOIN books bk ON b.book_id = bk.id 
      GROUP BY bk.id, bk.title, bk.author, bk.isbn
      ORDER BY times_borrowed DESC 
      LIMIT 10
    `);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({message: "Error fetching analytics"});
  }
};

exports.trends = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT 
        DATE(borrow_date) as date, 
        DATE_FORMAT(borrow_date, '%Y-%m-%d') as day,
        COUNT(*) as borrows 
      FROM borrows 
      GROUP BY DATE(borrow_date)
      ORDER BY date DESC 
      LIMIT 30
    `);

    // Reverse to get chronological order
    const reversed = rows.reverse();
    res.json(reversed);
  } catch (err) {
    console.error(err);
    res.status(500).json({message: "Error fetching trends"});
  }
};
