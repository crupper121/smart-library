// backend/src/routes/recommend.js
const router = require('express').Router();
const { authenticateToken } = require('../middleware/auth');
const recommendCtrl = require('../controllers/recommendationController');

router.use(authenticateToken);

router.get('/:userId', recommendCtrl.getRecommendations);

module.exports = router;
