const router = require('express').Router();
const { auth, adminOnly } = require('../middlewares/auth');
const ctrl = require('../controllers/importController');

router.post('/', auth, adminOnly, ctrl.upload, ctrl.importFile);

module.exports = router;
