// backend/src/routes/books.js
const router = require('express').Router();
const { authenticateToken } = require('../middleware/auth');
const bookCtrl = require('../controllers/bookController');

// All book routes are protected by JWT
router.use(authenticateToken);

router.get('/', bookCtrl.getAll);
router.get('/:id', bookCtrl.getOne);

// Admin-only routes would normally have an extra authorizeRole('admin') middleware
router.post('/', bookCtrl.create);
router.put('/:id', bookCtrl.update);
router.delete('/:id', bookCtrl.remove);
router.post('/:id/rate', bookCtrl.rateBook);

module.exports = router;
