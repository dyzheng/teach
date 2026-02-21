const Submission = require('../models/Submission');
const Problem = require('../models/Problem');
const User = require('../models/User');

exports.submit = async (req, res, next) => {
  try {
    const { problemId, answer, timeSpent } = req.body;
    const problem = await Problem.findById(problemId);
    if (!problem) return res.status(404).json({ code: 404, message: '题目不存在' });

    let isCorrect = null;
    if (problem.type === 'choice' || problem.type === 'fill') {
      isCorrect = answer.trim() === problem.answer.trim();
    }

    const submission = await Submission.create({
      userId: req.user._id,
      problemId,
      answer,
      isCorrect,
      timeSpent,
    });

    // 更新用户统计
    if (isCorrect) {
      const today = new Date().toDateString();
      const lastActive = req.user.stats.lastActiveDate?.toDateString();
      const yesterday = new Date(Date.now() - 86400000).toDateString();

      const updates = { $inc: { 'stats.totalSolved': 1 } };
      if (lastActive === yesterday) {
        updates.$inc['stats.streak'] = 1;
      } else if (lastActive !== today) {
        updates.$set = { 'stats.streak': 1 };
      }
      updates.$set = { ...updates.$set, 'stats.lastActiveDate': new Date() };
      await User.findByIdAndUpdate(req.user._id, updates);
    }

    res.json({ code: 0, message: 'ok', data: { submission, correctAnswer: problem.answer } });
  } catch (err) {
    next(err);
  }
};

exports.history = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;
    const [list, total] = await Promise.all([
      Submission.find({ userId: req.user._id }).populate('problemId', 'title category difficulty').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Submission.countDocuments({ userId: req.user._id }),
    ]);
    res.json({ code: 0, message: 'ok', data: { list, total } });
  } catch (err) {
    next(err);
  }
};

exports.wrongBook = async (req, res, next) => {
  try {
    const { category } = req.query;
    const filter = { userId: req.user._id, isCorrect: false };
    const submissions = await Submission.find(filter).populate('problemId').sort({ createdAt: -1 });

    // 按知识点分组
    const grouped = {};
    submissions.forEach(s => {
      if (!s.problemId) return;
      const cat = s.problemId.category;
      if (category && cat !== category) return;
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(s);
    });

    res.json({ code: 0, message: 'ok', data: grouped });
  } catch (err) {
    next(err);
  }
};
