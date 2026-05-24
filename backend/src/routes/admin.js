// backend/src/routes/admin.js
const router = require("express").Router();
const {authenticateToken} = require("../middleware/auth");
const {authorizeRole} = require("../middleware/role");
const adminCtrl = require("../controllers/adminController");

// All admin routes require authentication and admin role
router.use(authenticateToken);
// authorizeRole returns a middleware that checks for allowed roles
router.use(authorizeRole("admin"));

router.get("/data-stats", adminCtrl.getDataStats);
router.post("/train-model", adminCtrl.trainModel);
router.get("/train-status", adminCtrl.getTrainStatus);
router.get("/model-info", adminCtrl.getModelInfo);
router.get("/sample-data", adminCtrl.getSampleData);

module.exports = router;
