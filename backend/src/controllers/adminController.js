// backend/src/controllers/adminController.js
const pool = require("../../config/db");
const {execFile} = require("child_process");
const path = require("path");
const fs = require("fs");

// Store training status in memory (in production, use Redis or DB)
let trainingStatus = {
  isTraining: false,
  progress: 0,
  logs: [],
  startTime: null,
  error: null,
  lastCompletedAt: null,
};

/**
 * Get comprehensive data statistics
 */
exports.getDataStats = async (req, res) => {
  try {
    // Get book and user counts
    const [[booksData]] = await pool.query("SELECT COUNT(*) as total FROM books");
    const [[usersData]] = await pool.query("SELECT COUNT(*) as total FROM users WHERE role = 'student'");
    const [[ratingsData]] = await pool.query("SELECT COUNT(*) as total FROM ratings");
    const [[adminsData]] = await pool.query("SELECT COUNT(*) as total FROM users WHERE role = 'admin'");

    // Get books with images
    const [[booksWithImages]] = await pool.query("SELECT COUNT(*) as total FROM books WHERE cover_image_l IS NOT NULL");

    // Get active borrows
    const [[activeBorrows]] = await pool.query("SELECT COUNT(*) as total FROM borrows WHERE status = 'borrowed'");

    // Get returned borrows
    const [[returnedBorrows]] = await pool.query("SELECT COUNT(*) as total FROM borrows WHERE status = 'returned'");

    // Get overdue borrows
    const [[overdueBorrows]] = await pool.query("SELECT COUNT(*) as total FROM borrows WHERE status = 'borrowed' AND due_date < CURDATE()");

    // Check if model files exist and their info
    const modelDir = path.join(__dirname, "../../ml");
    const similarityPath = path.join(modelDir, "item_similarity.pkl");
    const isbnsPath = path.join(modelDir, "isbns.pkl");

    const modelExists = fs.existsSync(similarityPath) && fs.existsSync(isbnsPath);
    let modelSize = 0;
    let modelModifiedAt = null;

    if (modelExists) {
      const stats = fs.statSync(similarityPath);
      modelSize = (stats.size / (1024 * 1024)).toFixed(2); // MB
      modelModifiedAt = stats.mtime;
    }

    res.json({
      data: {
        books: booksData.total,
        booksWithImages: booksWithImages.total,
        users: usersData.total,
        admins: adminsData.total,
        ratings: ratingsData.total,
        activeBorrows: activeBorrows.total,
        returnedBorrows: returnedBorrows.total,
        overdueBorrows: overdueBorrows.total,
      },
      model: {
        exists: modelExists,
        size: modelSize + " MB",
        lastTrainedAt: modelModifiedAt,
      },
      training: trainingStatus,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({message: "Error fetching data statistics", error: err.message});
  }
};

/**
 * Trigger ML model training
 */
exports.trainModel = async (req, res) => {
  try {
    // Prevent multiple concurrent trainings
    if (trainingStatus.isTraining) {
      return res.status(400).json({
        message: "Model training already in progress",
        status: trainingStatus,
      });
    }

    // Initialize training state
    trainingStatus = {
      isTraining: true,
      progress: 0,
      logs: ["🚀 Starting ML Model Training..."],
      startTime: new Date(),
      error: null,
      lastCompletedAt: trainingStatus.lastCompletedAt,
    };

    // Run training script
    const trainScriptPath = path.join(__dirname, "../../ml/train_model.py");
    const pythonProcess = execFile("python", [trainScriptPath], (error, stdout, stderr) => {
      if (error) {
        trainingStatus.isTraining = false;
        trainingStatus.error = error.message;
        trainingStatus.logs.push(`❌ Training failed: ${error.message}`);
        console.error("Training error:", error);
      } else {
        trainingStatus.isTraining = false;
        trainingStatus.progress = 100;
        trainingStatus.lastCompletedAt = new Date();
        trainingStatus.logs.push("✅ Training completed successfully!");
      }
    });

    // Capture stdout line by line
    pythonProcess.stdout?.on("data", (data) => {
      const lines = data
        .toString()
        .split("\n")
        .filter((line) => line.trim());
      lines.forEach((line) => {
        trainingStatus.logs.push(line);
        // Update progress based on logs
        if (line.includes("Loaded")) trainingStatus.progress = 20;
        if (line.includes("Filtered")) trainingStatus.progress = 40;
        if (line.includes("Creating")) trainingStatus.progress = 60;
        if (line.includes("Computing")) trainingStatus.progress = 80;
        if (line.includes("Saved")) trainingStatus.progress = 95;
      });
    });

    pythonProcess.stderr?.on("data", (data) => {
      const lines = data
        .toString()
        .split("\n")
        .filter((line) => line.trim());
      lines.forEach((line) => {
        if (!line.includes("PerformanceWarning")) {
          trainingStatus.logs.push(`⚠️ ${line}`);
        }
      });
    });

    res.json({
      message: "Training started",
      status: trainingStatus,
    });
  } catch (err) {
    console.error(err);
    trainingStatus.isTraining = false;
    trainingStatus.error = err.message;
    res.status(500).json({
      message: "Error starting training",
      error: err.message,
    });
  }
};

/**
 * Get training status
 */
exports.getTrainStatus = (req, res) => {
  res.json(trainingStatus);
};

/**
 * Get model information
 */
exports.getModelInfo = async (req, res) => {
  try {
    const modelDir = path.join(__dirname, "../../ml");
    const similarityPath = path.join(modelDir, "item_similarity.pkl");
    const isbnsPath = path.join(modelDir, "isbns.pkl");

    const modelExists = fs.existsSync(similarityPath) && fs.existsSync(isbnsPath);

    if (!modelExists) {
      return res.json({
        exists: false,
        message: "No trained model found. Run training first.",
      });
    }

    const stats = fs.statSync(similarityPath);
    const [[ratingsData]] = await pool.query("SELECT COUNT(*) as total FROM ratings");
    const [[booksData]] = await pool.query("SELECT COUNT(*) as total FROM books");

    res.json({
      exists: true,
      sizeInMB: (stats.size / (1024 * 1024)).toFixed(2),
      lastTrainedAt: stats.mtime,
      trainingDataStats: {
        totalRatings: ratingsData.total,
        totalBooks: booksData.total,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Error getting model info",
      error: err.message,
    });
  }
};

/**
 * Get sample data for verification
 */
exports.getSampleData = async (req, res) => {
  try {
    // Get sample books
    const [sampleBooks] = await pool.query("SELECT id, title, author, isbn, cover_image_l FROM books WHERE cover_image_l IS NOT NULL LIMIT 5");

    // Get sample ratings
    const [sampleRatings] = await pool.query(`
      SELECT r.user_id, r.book_id, r.rating, b.title, b.author 
      FROM ratings r 
      JOIN books b ON r.book_id = b.id 
      LIMIT 5
    `);

    // Get recent borrows
    const [recentBorrows] = await pool.query(`
      SELECT b.id, b.user_id, b.book_id, b.status, bk.title, u.name 
      FROM borrows b 
      JOIN books bk ON b.book_id = bk.id 
      JOIN users u ON b.user_id = u.id 
      ORDER BY b.borrow_date DESC 
      LIMIT 5
    `);

    res.json({
      sampleBooks,
      sampleRatings,
      recentBorrows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: "Error fetching sample data",
      error: err.message,
    });
  }
};
