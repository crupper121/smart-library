// backend/src/routes/analytics.js
const router = require('express').Router();
const { authenticateToken } = require('../middleware/auth');
const analyticsCtrl = require('../controllers/analyticsController');

// In a real app, these should also check for admin role
router.use(authenticateToken);

router.get('/dashboard', analyticsCtrl.dashboard);
router.get('/most-borrowed', analyticsCtrl.mostBorrowed);
router.get('/trends', analyticsCtrl.trends);

module.exports = router;
