const router = require('express').Router();
const { auth } = require('../middlewares/auth');
const ChatSession = require('../models/ChatSession');

router.get('/sessions', auth, async (req, res, next) => {
  try {
    const sessions = await ChatSession.find({ userId: req.user._id })
      .sort({ updatedAt: -1 }).limit(50);
    res.json({ code: 0, message: 'ok', data: sessions });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
