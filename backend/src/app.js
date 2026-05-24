// src/app.js
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const authRoutes = require("./routes/auth");
const bookRoutes = require("./routes/books");
const borrowRoutes = require("./routes/borrow");
const recRoutes = require("./routes/recommend");
const dashRoutes = require("./routes/analytics");
const adminRoutes = require("./routes/admin");
const ratingsRoutes = require("./routes/ratings");

const app = express();

// Global middlewares
app.use(cors());
app.use(helmet());
app.use(express.json());
app.use(morgan("dev"));

// Route registration
app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/borrow", borrowRoutes);
app.use("/api/recommend", recRoutes);
app.use("/api/dashboard", dashRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/ratings", ratingsRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({message: "Endpoint not found"});
});

module.exports = app;
