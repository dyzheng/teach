const Problem = require('../models/Problem');
const Submission = require('../models/Submission');

exports.list = async (req, res, next) => {
  try {
    const { category, level, difficulty, type, tag, status, page = 1, limit = 20 } = req.query;
    const filter = { status: 'approved' };
    if (category) filter.category = category;
    if (level) filter.level = level;
    if (difficulty) filter.difficulty = Number(difficulty);
    if (type) filter.type = type;
    if (tag) filter.tags = tag;
    if (req.user.role === 'admin' && status) filter.status = status;

    const skip = (page - 1) * limit;
    const [problems, total] = await Promise.all([
      Problem.find(filter).select('-answer -aiAnalysis').sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
      Problem.countDocuments(filter),
    ]);

    // 附加当前用户的做题状态
    const problemIds = problems.map(p => p._id);
    const submissions = await Submission.find({ userId: req.user._id, problemId: { $in: problemIds } });
    const subMap = {};
    submissions.forEach(s => { subMap[s.problemId.toString()] = s.isCorrect; });

    const data = problems.map(p => ({
      ...p.toObject(),
      solved: subMap[p._id.toString()] !== undefined,
      correct: subMap[p._id.toString()] || false,
    }));

    res.json({ code: 0, message: 'ok', data: { list: data, total, page: Number(page), limit: Number(limit) } });
  } catch (err) {
    next(err);
  }
};

exports.detail = async (req, res, next) => {
  try {
    const problem = await Problem.findById(req.params.id);
    if (!problem) return res.status(404).json({ code: 404, message: '题目不存在' });
    res.json({ code: 0, message: 'ok', data: problem });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const problem = await Problem.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ code: 0, message: 'ok', data: problem });
  } catch (err) {
    next(err);
  }
};

exports.update = async (req, res, next) => {
  try {
    const problem = await Problem.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!problem) return res.status(404).json({ code: 404, message: '题目不存在' });
    res.json({ code: 0, message: 'ok', data: problem });
  } catch (err) {
    next(err);
  }
};

exports.remove = async (req, res, next) => {
  try {
    await Problem.findByIdAndDelete(req.params.id);
    res.json({ code: 0, message: 'ok', data: null });
  } catch (err) {
    next(err);
  }
};
