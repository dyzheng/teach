const router = require('express').Router();
const { auth, adminOnly } = require('../middlewares/auth');
const ctrl = require('../controllers/problemController');

router.get('/', auth, ctrl.list);
router.get('/:id', auth, ctrl.detail);
router.post('/', auth, adminOnly, ctrl.create);
router.put('/:id', auth, adminOnly, ctrl.update);
router.delete('/:id', auth, adminOnly, ctrl.remove);

module.exports = router;
