const Problem = require('../models/Problem');
const Submission = require('../models/Submission');
const aiService = require('../services/aiService');

exports.analyze = async (req, res, next) => {
  try {
    const problem = await Problem.findById(req.params.problemId);
    if (!problem) return res.status(404).json({ code: 404, message: '题目不存在' });

    if (problem.aiAnalysis) {
      return res.json({ code: 0, message: 'ok', data: { analysis: problem.aiAnalysis, cached: true } });
    }

    const analysis = await aiService.analyzeProblem(problem);
    problem.aiAnalysis = analysis;
    await problem.save();

    res.json({ code: 0, message: 'ok', data: { analysis, cached: false } });
  } catch (err) {
    next(err);
  }
};

exports.generate = async (req, res, next) => {
  try {
    const { category, level, difficulty, topic } = req.body;
    const generated = await aiService.generateProblem({ category, level, difficulty, topic });
    if (!generated) return res.status(500).json({ code: 500, message: 'AI 生成失败，请重试' });

    const problem = await Problem.create({
      ...generated,
      category, level, difficulty,
      type: 'proof',
      status: 'pending',
      createdBy: req.user._id,
    });

    res.json({ code: 0, message: 'ok', data: problem });
  } catch (err) {
    next(err);
  }
};

exports.weakPoints = async (req, res, next) => {
  try {
    const submissions = await Submission.find({ userId: req.user._id })
      .populate('problemId', 'category tags')
      .sort({ createdAt: -1 })
      .limit(100);

    const result = await aiService.analyzeWeakPoints(submissions);

    await require('../models/User').findByIdAndUpdate(req.user._id, {
      'stats.weakPoints': result.weakPoints,
    });

    res.json({ code: 0, message: 'ok', data: result });
  } catch (err) {
    next(err);
  }
};
