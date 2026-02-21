const router = require('express').Router();
const { auth } = require('../middlewares/auth');
const ctrl = require('../controllers/submissionController');

router.post('/', auth, ctrl.submit);
router.get('/history', auth, ctrl.history);
router.get('/wrongbook', auth, ctrl.wrongBook);

module.exports = router;
