const router = require('express').Router();
const { auth, adminOnly } = require('../middlewares/auth');
const { aiLimiter } = require('../middlewares/rateLimiter');
const ctrl = require('../controllers/aiController');

router.get('/analyze/:problemId', auth, aiLimiter, ctrl.analyze);
router.post('/generate', auth, adminOnly, aiLimiter, ctrl.generate);
router.get('/weak-points', auth, aiLimiter, ctrl.weakPoints);

module.exports = router;
