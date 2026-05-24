// backend/src/routes/ratings.js
const router = require("express").Router();
const {authenticateToken} = require("../middleware/auth");
const ratingsCtrl = require("../controllers/ratingsController");

router.use(authenticateToken);

router.post("/", ratingsCtrl.rateBook);
router.get("/my", ratingsCtrl.myRatings);

module.exports = router;
