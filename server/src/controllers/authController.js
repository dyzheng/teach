const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { code2Session } = require('../services/wechatService');

exports.login = async (req, res, next) => {
  try {
    const { code, nickname, avatar } = req.body;
    if (!code) return res.status(400).json({ code: 400, message: '缺少 code 参数' });

    const session = await code2Session(code);
    let user = await User.findOne({ openid: session.openid });

    if (!user) {
      user = await User.create({
        openid: session.openid,
        nickname: nickname || '匿名用户',
        avatar,
      });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({ code: 0, message: 'ok', data: { token, user } });
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res) => {
  res.json({ code: 0, message: 'ok', data: req.user });
};

exports.updateProfile = async (req, res, next) => {
  try {
    const { nickname, avatar, grade } = req.body;
    const updates = {};
    if (nickname) updates.nickname = nickname;
    if (avatar) updates.avatar = avatar;
    if (grade) updates.grade = grade;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json({ code: 0, message: 'ok', data: user });
  } catch (err) {
    next(err);
  }
};
