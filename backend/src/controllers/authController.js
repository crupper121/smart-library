// backend/src/controllers/authController.js
const pool = require("../../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const {body, validationResult} = require("express-validator");

// Validation middleware (can be used in routes)
exports.validateSignup = [body("username").isLength({min: 3}).trim(), body("email").isEmail().normalizeEmail(), body("password").isLength({min: 6})];

exports.validateLogin = [body("email").isEmail().normalizeEmail(), body("password").exists()];

// POST /signup
exports.signup = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({errors: errors.array()});
  }
  const {username, email, password, role} = req.body;
  try {
    const hash = await bcrypt.hash(password, 12);
    const sql = `INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?);`;
    const [result] = await pool.execute(sql, [username, email, hash, role || "student"]);
    const token = jwt.sign({id: result.insertId, role: role || "student"}, process.env.JWT_SECRET, {expiresIn: "1h"});
    res.status(201).json({token, userId: result.insertId, role: role || "student", username});
  } catch (err) {
    console.error(err);
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({message: "Username or email already exists"});
    }
    res.status(500).json({message: "Server error"});
  }
};

// POST /login
exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({errors: errors.array()});
  }
  const {email, password} = req.body;
  try {
    const [users] = await pool.execute("SELECT * FROM users WHERE email = ? LIMIT 1", [email]);
    if (users.length === 0) {
      return res.status(401).json({message: "Invalid credentials"});
    }
    const user = users[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({message: "Invalid credentials"});
    }
    const token = jwt.sign({id: user.id, role: user.role}, process.env.JWT_SECRET, {expiresIn: "1h"});
    res.json({token, userId: user.id, role: user.role, username: user.username});
  } catch (err) {
    console.error(err);
    res.status(500).json({message: "Server error"});
  }
};
