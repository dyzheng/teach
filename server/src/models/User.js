const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  openid: { type: String, required: true, unique: true },
  nickname: { type: String, default: '匿名用户' },
  avatar: String,
  role: { type: String, enum: ['student', 'teacher', 'admin'], default: 'student' },
  grade: String,
  stats: {
    totalSolved: { type: Number, default: 0 },
    streak: { type: Number, default: 0 },
    lastActiveDate: Date,
    weakPoints: [String]
  }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
