// backend/src/routes/borrow.js
const router = require('express').Router();
const { authenticateToken } = require('../middleware/auth');
const borrowCtrl = require('../controllers/borrowController');

router.use(authenticateToken);

router.post('/', borrowCtrl.borrow);
router.post('/:id/return', borrowCtrl.return);
router.get('/my', borrowCtrl.myHistory);

module.exports = router;
