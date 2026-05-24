// backend/src/scripts/import_data.js
const fs = require("fs");
const path = require("path");
const csv = require("csv-parser");
const pool = require("../../config/db");

// Helper to read CSV and return rows as array of objects
function readCSV(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(filePath)
      .pipe(csv({separator: ";"})) // Handle semicolon separator
      .on("data", (data) => rows.push(data))
      .on("end", () => resolve(rows))
      .on("error", reject);
  });
}

// Simple data cleaning
function cleanRows(rows, requiredFields) {
  return rows.filter((row) => requiredFields.every((f) => row[f] && row[f].trim() !== "" && row[f] !== "NULL"));
}

async function importUsers() {
  const file = path.resolve(__dirname, "../../../books_data/users.csv");
  const rows = await readCSV(file);
  // Map User-ID to username/email for the demo
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const bcrypt = require("bcryptjs");
    const hash = await bcrypt.hash("password123", 12);
    const sql = `INSERT IGNORE INTO users (id, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?) ;`;
    for (const r of rows) {
      const id = r["User-ID"];
      if (!id) continue;
      await conn.execute(sql, [id, `user${id}`, `user${id}@example.com`, hash, "student"]);
    }
    await conn.commit();
    console.log(`Imported ${rows.length} users`);
  } catch (e) {
    await conn.rollback();
    console.error("User import error", e);
  } finally {
    conn.release();
  }
}

async function importCategories() {
  const file = path.resolve(__dirname, "../../../books_data/books.csv");
  const rows = await readCSV(file);
  const publishers = new Set();
  rows.forEach((r) => {
    if (r["Publisher"]) publishers.add(r["Publisher"].trim());
  });
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const sql = `INSERT IGNORE INTO categories (name) VALUES (?);`;
    for (const pub of publishers) {
      await conn.execute(sql, [pub]);
    }
    await conn.commit();
    console.log(`Imported ${publishers.size} categories (publishers)`);
  } catch (e) {
    await conn.rollback();
    console.error("Category import error", e);
  } finally {
    conn.release();
  }
}

async function ensureBookImageColumn() {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.execute(
      `SELECT COUNT(*) AS count
       FROM INFORMATION_SCHEMA.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'books'
         AND COLUMN_NAME = 'cover_image_l'`,
    );

    if (rows[0].count === 0) {
      await conn.execute(`ALTER TABLE books ADD COLUMN cover_image_l VARCHAR(500) NULL AFTER isbn`);
      console.log("Added cover_image_l column to books table");
    }
  } finally {
    conn.release();
  }
}

async function importBooks() {
  const file = path.resolve(__dirname, "../../../books_data/books.csv");
  const rows = await readCSV(file);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Increase max packet size for batch inserts if needed, but here we do single for safety with IGNORE
    const sql = `INSERT IGNORE INTO books (title, author, isbn, cover_image_l, publication_year, total_copies, available_copies, category_id)
                 VALUES (?, ?, ?, ?, ?, ?, ?, (SELECT id FROM categories WHERE name = ? LIMIT 1));`;
    for (const r of rows) {
      const year = parseInt(r["Year-Of-Publication"]);
      await conn.execute(sql, [
        r["Book-Title"],
        r["Book-Author"],
        r["ISBN"] || null,
        r["Image-URL-L"]?.trim() || null,
        year > 0 && year <= 2026 ? year : null,
        10, // Default inventory
        10,
        r["Publisher"] || null,
      ]);
    }
    await conn.commit();
    console.log(`Imported ${rows.length} books`);
  } catch (e) {
    await conn.rollback();
    console.error("Books import error", e);
  } finally {
    conn.release();
  }
}

async function importRatings() {
  const file = path.resolve(__dirname, "../../../books_data/ratings.csv");
  const rows = await readCSV(file);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const sql = `INSERT IGNORE INTO ratings (user_id, book_id, rating) 
                 VALUES (?, (SELECT id FROM books WHERE isbn = ? LIMIT 1), ?);`;
    let count = 0;
    for (const r of rows) {
      const rating = parseInt(r["Book-Rating"]);
      if (rating > 0) {
        // Only import positive ratings for recommendation quality
        await conn.execute(sql, [r["User-ID"], r["ISBN"], rating]);
        count++;
      }
    }
    await conn.commit();
    console.log(`Imported ${count} ratings`);
  } catch (e) {
    await conn.rollback();
    console.error("Ratings import error", e);
  } finally {
    conn.release();
  }
}

async function main() {
  console.log("⏳ Starting data import (this may take a few minutes)...");
  await importUsers();
  await importCategories();
  await ensureBookImageColumn();
  await importBooks();
  await importRatings();
  console.log("✅ All data successfully imported");
  process.exit(0);
}

main().catch((err) => {
  console.error("Import script failed", err);
  process.exit(1);
});
