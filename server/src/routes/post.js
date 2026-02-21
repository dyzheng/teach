const router = require('express').Router();
const { auth } = require('../middlewares/auth');
const ctrl = require('../controllers/postController');

router.get('/', auth, ctrl.list);
router.get('/:id', auth, ctrl.detail);
router.post('/', auth, ctrl.create);
router.post('/:id/comment', auth, ctrl.addComment);
router.post('/:id/like', auth, ctrl.like);

module.exports = router;
