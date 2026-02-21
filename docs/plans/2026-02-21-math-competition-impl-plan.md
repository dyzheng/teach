# 数学竞赛刷题小程序 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a WeChat mini-program for math competition students (junior/senior high) with problem bank, online practice, AI tutoring, and community forum.

**Architecture:** Node.js + Express backend with MongoDB for flexible problem storage, Redis for caching/rate-limiting, Socket.io for real-time AI chat. Native WeChat mini-program frontend with LaTeX rendering. Claude API for AI analysis, tutoring, and problem generation.

**Tech Stack:** Node.js, Express, MongoDB, Mongoose, Redis, Socket.io, Claude API (Anthropic SDK), WeChat Mini-Program (native), mini-latex

---

## Phase 1: 项目初始化与基础设施

### Task 1: 初始化后端项目

**Files:**
- Create: `server/package.json`
- Create: `server/src/app.js`
- Create: `server/.env.example`
- Create: `server/.gitignore`

**Step 1: 初始化 npm 项目并安装依赖**

```bash
cd /root/teach
mkdir -p server/src
cd server
npm init -y
npm install express mongoose dotenv cors helmet morgan express-rate-limit jsonwebtoken socket.io @anthropic-ai/sdk redis ioredis multer xlsx
npm install -D nodemon jest supertest
```

**Step 2: 创建 .env.example**

```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/math-competition
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-jwt-secret-here
ANTHROPIC_API_KEY=your-anthropic-api-key
WECHAT_APPID=your-wechat-appid
WECHAT_SECRET=your-wechat-secret
```

**Step 3: 创建 app.js 入口文件**

```javascript
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = { app, io };
```

**Step 4: 配置 package.json scripts**

在 `package.json` 中添加:
```json
{
  "scripts": {
    "dev": "nodemon src/app.js",
    "start": "node src/app.js",
    "test": "jest --runInBand"
  }
}
```

**Step 5: 创建 .gitignore**

```
node_modules/
.env
*.log
```

**Step 6: Commit**

```bash
git add server/
git commit -m "feat: initialize backend project with Express + MongoDB + Socket.io"
```

---

### Task 2: 创建 Mongoose 数据模型

**Files:**
- Create: `server/src/models/Problem.js`
- Create: `server/src/models/User.js`
- Create: `server/src/models/Submission.js`
- Create: `server/src/models/Post.js`
- Create: `server/src/models/ChatSession.js`
- Create: `server/src/models/index.js`

**Step 1: 创建 Problem 模型**

```javascript
// server/src/models/Problem.js
const mongoose = require('mongoose');

const problemSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  images: [String],
  category: { type: String, enum: ['algebra', 'geometry', 'number_theory', 'combinatorics'], required: true },
  level: { type: String, enum: ['junior', 'senior'], required: true },
  difficulty: { type: Number, min: 1, max: 5, required: true },
  source: String,
  tags: [String],
  type: { type: String, enum: ['proof', 'fill', 'choice'], required: true },
  choices: [String],
  answer: { type: String, required: true },
  aiAnalysis: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  status: { type: String, enum: ['draft', 'pending', 'approved'], default: 'pending' }
}, { timestamps: true });

problemSchema.index({ category: 1, level: 1, difficulty: 1 });
problemSchema.index({ tags: 1 });
problemSchema.index({ status: 1 });

module.exports = mongoose.model('Problem', problemSchema);
```

**Step 2: 创建 User 模型**

```javascript
// server/src/models/User.js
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
```

**Step 3: 创建 Submission 模型**

```javascript
// server/src/models/Submission.js
const mongoose = require('mongoose');

const submissionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
  answer: { type: String, required: true },
  isCorrect: Boolean,
  timeSpent: Number,
}, { timestamps: true });

submissionSchema.index({ userId: 1, problemId: 1 });
submissionSchema.index({ userId: 1, isCorrect: 1 });

module.exports = mongoose.model('Submission', submissionSchema);
```

**Step 4: 创建 Post 模型**

```javascript
// server/src/models/Post.js
const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
}, { timestamps: true });

const postSchema = new mongoose.Schema({
  type: { type: String, enum: ['discussion', 'solution'], required: true },
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', default: null },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  images: [String],
  likes: { type: Number, default: 0 },
  likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [commentSchema],
}, { timestamps: true });

postSchema.index({ type: 1, createdAt: -1 });
postSchema.index({ problemId: 1 });

module.exports = mongoose.model('Post', postSchema);
```

**Step 5: 创建 ChatSession 模型**

```javascript
// server/src/models/ChatSession.js
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'], required: true },
  content: { type: String, required: true },
}, { timestamps: true });

const chatSessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem' },
  messages: [messageSchema],
}, { timestamps: true });

chatSessionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('ChatSession', chatSessionSchema);
```

**Step 6: 创建 index.js 统一导出**

```javascript
// server/src/models/index.js
module.exports = {
  Problem: require('./Problem'),
  User: require('./User'),
  Submission: require('./Submission'),
  Post: require('./Post'),
  ChatSession: require('./ChatSession'),
};
```

**Step 7: Commit**

```bash
git add server/src/models/
git commit -m "feat: add Mongoose models for Problem, User, Submission, Post, ChatSession"
```

---

### Task 3: 创建中间件 — 鉴权与限流

**Files:**
- Create: `server/src/middlewares/auth.js`
- Create: `server/src/middlewares/rateLimiter.js`
- Create: `server/src/middlewares/errorHandler.js`

**Step 1: 创建 JWT 鉴权中间件**

```javascript
// server/src/middlewares/auth.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) return res.status(401).json({ code: 401, message: '未登录' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    if (!user) return res.status(401).json({ code: 401, message: '用户不存在' });

    req.user = user;
    next();
  } catch (err) {
    res.status(401).json({ code: 401, message: 'token 无效' });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ code: 403, message: '需要管理员权限' });
  }
  next();
};

module.exports = { auth, adminOnly };
```

**Step 2: 创建限流中间件**

```javascript
// server/src/middlewares/rateLimiter.js
const rateLimit = require('express-rate-limit');

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { code: 429, message: '请求过于频繁，请稍后再试' },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { code: 429, message: 'AI 请求过于频繁，请稍后再试' },
});

module.exports = { apiLimiter, aiLimiter };
```

**Step 3: 创建统一错误处理**

```javascript
// server/src/middlewares/errorHandler.js
const errorHandler = (err, req, res, next) => {
  console.error(err.stack);
  const status = err.status || 500;
  res.status(status).json({
    code: status,
    message: err.message || '服务器内部错误',
    data: null,
  });
};

module.exports = errorHandler;
```

**Step 4: Commit**

```bash
git add server/src/middlewares/
git commit -m "feat: add auth, rate-limiter, and error handler middlewares"
```

---

## Phase 2: 后端 API 路由与控制器

### Task 4: 用户系统 — 微信登录 API

**Files:**
- Create: `server/src/routes/auth.js`
- Create: `server/src/controllers/authController.js`
- Create: `server/src/services/wechatService.js`

**Step 1: 创建微信登录服务**

```javascript
// server/src/services/wechatService.js
const https = require('https');

async function code2Session(code) {
  const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${process.env.WECHAT_APPID}&secret=${process.env.WECHAT_SECRET}&js_code=${code}&grant_type=authorization_code`;
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const parsed = JSON.parse(data);
        if (parsed.errcode) reject(new Error(parsed.errmsg));
        else resolve(parsed);
      });
    }).on('error', reject);
  });
}

module.exports = { code2Session };
```

**Step 2: 创建登录控制器**

```javascript
// server/src/controllers/authController.js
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
```

**Step 3: 创建路由**

```javascript
// server/src/routes/auth.js
const router = require('express').Router();
const { auth } = require('../middlewares/auth');
const ctrl = require('../controllers/authController');

router.post('/login', ctrl.login);
router.get('/profile', auth, ctrl.getProfile);
router.put('/profile', auth, ctrl.updateProfile);

module.exports = router;
```

**Step 4: Commit**

```bash
git add server/src/routes/auth.js server/src/controllers/authController.js server/src/services/wechatService.js
git commit -m "feat: add WeChat login and user profile API"
```

---

### Task 5: 题库 CRUD API

**Files:**
- Create: `server/src/routes/problem.js`
- Create: `server/src/controllers/problemController.js`

**Step 1: 创建题目控制器**

```javascript
// server/src/controllers/problemController.js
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
```

**Step 2: 创建路由**

```javascript
// server/src/routes/problem.js
const router = require('express').Router();
const { auth, adminOnly } = require('../middlewares/auth');
const ctrl = require('../controllers/problemController');

router.get('/', auth, ctrl.list);
router.get('/:id', auth, ctrl.detail);
router.post('/', auth, adminOnly, ctrl.create);
router.put('/:id', auth, adminOnly, ctrl.update);
router.delete('/:id', auth, adminOnly, ctrl.remove);

module.exports = router;
```

**Step 3: Commit**

```bash
git add server/src/routes/problem.js server/src/controllers/problemController.js
git commit -m "feat: add problem CRUD API with filtering and pagination"
```

---

### Task 6: 做题与提交 API

**Files:**
- Create: `server/src/routes/submission.js`
- Create: `server/src/controllers/submissionController.js`

**Step 1: 创建提交控制器**

```javascript
// server/src/controllers/submissionController.js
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
```

**Step 2: 创建路由**

```javascript
// server/src/routes/submission.js
const router = require('express').Router();
const { auth } = require('../middlewares/auth');
const ctrl = require('../controllers/submissionController');

router.post('/', auth, ctrl.submit);
router.get('/history', auth, ctrl.history);
router.get('/wrongbook', auth, ctrl.wrongBook);

module.exports = router;
```

**Step 3: Commit**

```bash
git add server/src/routes/submission.js server/src/controllers/submissionController.js
git commit -m "feat: add submission, history, and wrong-book API"
```

---

### Task 7: 论坛 API

**Files:**
- Create: `server/src/routes/post.js`
- Create: `server/src/controllers/postController.js`

**Step 1: 创建论坛控制器**

```javascript
// server/src/controllers/postController.js
const Post = require('../models/Post');

exports.list = async (req, res, next) => {
  try {
    const { type, problemId, sort = 'newest', page = 1, limit = 20 } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (problemId) filter.problemId = problemId;

    const sortBy = sort === 'hot' ? { likes: -1 } : { createdAt: -1 };
    const skip = (page - 1) * limit;

    const [list, total] = await Promise.all([
      Post.find(filter).populate('authorId', 'nickname avatar').sort(sortBy).skip(skip).limit(Number(limit)),
      Post.countDocuments(filter),
    ]);
    res.json({ code: 0, message: 'ok', data: { list, total } });
  } catch (err) {
    next(err);
  }
};

exports.detail = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('authorId', 'nickname avatar')
      .populate('comments.authorId', 'nickname avatar');
    if (!post) return res.status(404).json({ code: 404, message: '帖子不存在' });
    res.json({ code: 0, message: 'ok', data: post });
  } catch (err) {
    next(err);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { type, problemId, title, content, images } = req.body;
    const post = await Post.create({
      type, problemId: problemId || null, title, content,
      images: images || [], authorId: req.user._id,
    });
    res.status(201).json({ code: 0, message: 'ok', data: post });
  } catch (err) {
    next(err);
  }
};

exports.addComment = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ code: 404, message: '帖子不存在' });
    post.comments.push({ authorId: req.user._id, content: req.body.content });
    await post.save();
    res.json({ code: 0, message: 'ok', data: post });
  } catch (err) {
    next(err);
  }
};

exports.like = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ code: 404, message: '帖子不存在' });
    const userId = req.user._id.toString();
    const idx = post.likedBy.findIndex(id => id.toString() === userId);
    if (idx === -1) {
      post.likedBy.push(req.user._id);
      post.likes += 1;
    } else {
      post.likedBy.splice(idx, 1);
      post.likes -= 1;
    }
    await post.save();
    res.json({ code: 0, message: 'ok', data: { likes: post.likes, liked: idx === -1 } });
  } catch (err) {
    next(err);
  }
};
```

**Step 2: 创建路由**

```javascript
// server/src/routes/post.js
const router = require('express').Router();
const { auth } = require('../middlewares/auth');
const ctrl = require('../controllers/postController');

router.get('/', auth, ctrl.list);
router.get('/:id', auth, ctrl.detail);
router.post('/', auth, ctrl.create);
router.post('/:id/comment', auth, ctrl.addComment);
router.post('/:id/like', auth, ctrl.like);

module.exports = router;
```

**Step 3: Commit**

```bash
git add server/src/routes/post.js server/src/controllers/postController.js
git commit -m "feat: add forum post API with comments and likes"
```

---

## Phase 3: AI 智能体服务

### Task 8: AI 服务 — 题目解析与生成

**Files:**
- Create: `server/src/services/aiService.js`
- Create: `server/src/routes/ai.js`
- Create: `server/src/controllers/aiController.js`

**Step 1: 创建 AI 服务封装**

```javascript
// server/src/services/aiService.js
const Anthropic = require('@anthropic-ai/sdk');

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

exports.analyzeProblem = async (problem) => {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: '你是一位资深数学竞赛教练。请用清晰的步骤为学生讲解题目，使用 LaTeX 格式书写数学公式。先分析题目考查的知识点，再给出详细的解题思路和步骤。',
    messages: [{
      role: 'user',
      content: `请解析以下数学竞赛题：\n\n题目：${problem.title}\n\n${problem.content}\n\n题目类型：${problem.type}\n分类：${problem.category}\n难度：${problem.difficulty}/5`,
    }],
  });
  return response.content[0].text;
};

exports.generateProblem = async ({ category, level, difficulty, topic }) => {
  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: '你是一位数学竞赛出题专家。请按要求生成原创竞赛题目，使用 LaTeX 格式书写数学公式。返回 JSON 格式：{ "title": "简短标题", "content": "题目正文(LaTeX)", "answer": "标准答案/证明(LaTeX)", "tags": ["知识点标签"] }',
    messages: [{
      role: 'user',
      content: `请生成一道数学竞赛题：\n分类：${category}\n级别：${level === 'junior' ? '初中' : '高中'}\n难度：${difficulty}/5\n知识点：${topic || '不限'}`,
    }],
  });
  const text = response.content[0].text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
};

exports.chat = async (messages, problemContext) => {
  const systemPrompt = problemContext
    ? `你是一位耐心的数学竞赛辅导老师。学生正在做以下题目：\n\n${problemContext.title}\n${problemContext.content}\n\n请引导学生思考，给出提示而非直接答案。使用 LaTeX 格式书写公式。`
    : '你是一位数学竞赛辅导老师，请帮助学生解答数学问题。使用 LaTeX 格式书写公式。';

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
    system: systemPrompt,
    messages,
  });
  return response.content[0].text;
};

exports.analyzeWeakPoints = async (submissions) => {
  const summary = submissions.map(s => ({
    category: s.problemId?.category,
    tags: s.problemId?.tags,
    correct: s.isCorrect,
  }));

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 1024,
    system: '你是一位数学教育分析师。根据学生的做题记录分析薄弱知识点，返回 JSON：{ "weakPoints": ["知识点1", "知识点2"], "suggestions": "学习建议" }',
    messages: [{
      role: 'user',
      content: `以下是学生最近的做题记录：\n${JSON.stringify(summary)}`,
    }],
  });
  const text = response.content[0].text;
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  return jsonMatch ? JSON.parse(jsonMatch[0]) : { weakPoints: [], suggestions: '' };
};
```

**Step 2: 创建 AI 控制器**

```javascript
// server/src/controllers/aiController.js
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
```

**Step 3: 创建路由**

```javascript
// server/src/routes/ai.js
const router = require('express').Router();
const { auth, adminOnly } = require('../middlewares/auth');
const { aiLimiter } = require('../middlewares/rateLimiter');
const ctrl = require('../controllers/aiController');

router.get('/analyze/:problemId', auth, aiLimiter, ctrl.analyze);
router.post('/generate', auth, adminOnly, aiLimiter, ctrl.generate);
router.get('/weak-points', auth, aiLimiter, ctrl.weakPoints);

module.exports = router;
```

**Step 4: Commit**

```bash
git add server/src/services/aiService.js server/src/routes/ai.js server/src/controllers/aiController.js
git commit -m "feat: add AI service for problem analysis, generation, and weak-point detection"
```

---

### Task 9: AI 实时对话 — WebSocket

**Files:**
- Create: `server/src/services/chatSocket.js`
- Modify: `server/src/app.js` (挂载 socket handler)

**Step 1: 创建 Socket.io 对话处理**

```javascript
// server/src/services/chatSocket.js
const jwt = require('jsonwebtoken');
const ChatSession = require('../models/ChatSession');
const Problem = require('../models/Problem');
const aiService = require('./aiService');

const DAILY_LIMIT = 50;

module.exports = function setupChat(io) {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.userId;
      next();
    } catch (err) {
      next(new Error('认证失败'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('start_chat', async ({ problemId, sessionId }) => {
      try {
        let session;
        if (sessionId) {
          session = await ChatSession.findById(sessionId);
        }
        if (!session) {
          session = await ChatSession.create({
            userId: socket.userId,
            problemId: problemId || null,
            messages: [],
          });
        }
        socket.sessionId = session._id;
        socket.emit('chat_started', { sessionId: session._id, messages: session.messages });
      } catch (err) {
        socket.emit('error', { message: err.message });
      }
    });

    socket.on('send_message', async ({ content }) => {
      try {
        if (!socket.sessionId) return socket.emit('error', { message: '请先开始对话' });

        const session = await ChatSession.findById(socket.sessionId);

        // 检查每日限额
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayCount = await ChatSession.aggregate([
          { $match: { userId: session.userId, createdAt: { $gte: today } } },
          { $project: { msgCount: { $size: '$messages' } } },
          { $group: { _id: null, total: { $sum: '$msgCount' } } },
        ]);
        if (todayCount[0]?.total >= DAILY_LIMIT * 2) {
          return socket.emit('error', { message: '今日对话次数已达上限' });
        }

        session.messages.push({ role: 'user', content });

        let problemContext = null;
        if (session.problemId) {
          problemContext = await Problem.findById(session.problemId);
        }

        const aiMessages = session.messages.map(m => ({ role: m.role, content: m.content }));
        const reply = await aiService.chat(aiMessages, problemContext);

        session.messages.push({ role: 'assistant', content: reply });
        await session.save();

        socket.emit('ai_reply', { content: reply });
      } catch (err) {
        socket.emit('error', { message: 'AI 回复失败，请重试' });
      }
    });
  });
};
```

**Step 2: 在 app.js 中挂载 socket handler**

在 `server/src/app.js` 的 `const io = ...` 之后添加：

```javascript
const setupChat = require('./services/chatSocket');
setupChat(io);
```

**Step 3: Commit**

```bash
git add server/src/services/chatSocket.js server/src/app.js
git commit -m "feat: add real-time AI chat via WebSocket with daily limit"
```

---

### Task 10: 题目批量导入服务

**Files:**
- Create: `server/src/services/importService.js`
- Create: `server/src/routes/import.js`
- Create: `server/src/controllers/importController.js`

**Step 1: 创建导入服务**

```javascript
// server/src/services/importService.js
const xlsx = require('xlsx');
const Problem = require('../models/Problem');

exports.importFromExcel = async (buffer, userId) => {
  const workbook = xlsx.read(buffer, { type: 'buffer' });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = xlsx.utils.sheet_to_json(sheet);

  const problems = rows.map(row => ({
    title: row['标题'] || row.title,
    content: row['内容'] || row.content,
    category: row['分类'] || row.category,
    level: row['级别'] || row.level,
    difficulty: Number(row['难度'] || row.difficulty),
    source: row['来源'] || row.source || '',
    tags: (row['标签'] || row.tags || '').split(',').map(t => t.trim()).filter(Boolean),
    type: row['类型'] || row.type || 'fill',
    answer: row['答案'] || row.answer,
    status: 'pending',
    createdBy: userId,
  }));

  const result = await Problem.insertMany(problems, { ordered: false });
  return { imported: result.length, total: rows.length };
};

exports.importFromJSON = async (jsonData, userId) => {
  const problems = jsonData.map(item => ({
    ...item,
    status: 'pending',
    createdBy: userId,
  }));
  const result = await Problem.insertMany(problems, { ordered: false });
  return { imported: result.length, total: jsonData.length };
};
```

**Step 2: 创建导入控制器**

```javascript
// server/src/controllers/importController.js
const multer = require('multer');
const importService = require('../services/importService');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

exports.upload = upload.single('file');

exports.importFile = async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ code: 400, message: '请上传文件' });

    const ext = req.file.originalname.split('.').pop().toLowerCase();
    let result;

    if (ext === 'xlsx' || ext === 'xls') {
      result = await importService.importFromExcel(req.file.buffer, req.user._id);
    } else if (ext === 'json') {
      const jsonData = JSON.parse(req.file.buffer.toString());
      result = await importService.importFromJSON(jsonData, req.user._id);
    } else {
      return res.status(400).json({ code: 400, message: '仅支持 xlsx/xls/json 格式' });
    }

    res.json({ code: 0, message: 'ok', data: result });
  } catch (err) {
    next(err);
  }
};
```

**Step 3: 创建路由**

```javascript
// server/src/routes/import.js
const router = require('express').Router();
const { auth, adminOnly } = require('../middlewares/auth');
const ctrl = require('../controllers/importController');

router.post('/', auth, adminOnly, ctrl.upload, ctrl.importFile);

module.exports = router;
```

**Step 4: Commit**

```bash
git add server/src/services/importService.js server/src/routes/import.js server/src/controllers/importController.js
git commit -m "feat: add batch import from Excel/JSON for problems"
```

---

### Task 11: 注册所有路由到 app.js

**Files:**
- Modify: `server/src/app.js`

**Step 1: 在 app.js 中挂载所有路由**

在 `app.use(express.json(...))` 之后、`mongoose.connect(...)` 之前添加：

```javascript
const { apiLimiter } = require('./middlewares/rateLimiter');
const errorHandler = require('./middlewares/errorHandler');

app.use('/api', apiLimiter);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/problems', require('./routes/problem'));
app.use('/api/submissions', require('./routes/submission'));
app.use('/api/posts', require('./routes/post'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/import', require('./routes/import'));

// 放在所有路由之后
app.use(errorHandler);
```

**Step 2: Commit**

```bash
git add server/src/app.js
git commit -m "feat: register all API routes in app.js"
```

---

## Phase 4: 微信小程序前端

### Task 12: 初始化小程序项目结构

**Files:**
- Create: `miniprogram/app.js`
- Create: `miniprogram/app.json`
- Create: `miniprogram/app.wxss`
- Create: `miniprogram/project.config.json`
- Create: `miniprogram/sitemap.json`

**Step 1: 创建 app.json**

```json
{
  "pages": [
    "pages/index/index",
    "pages/problem/problem",
    "pages/forum/forum",
    "pages/post/post",
    "pages/post/create",
    "pages/chat/list",
    "pages/chat/chat",
    "pages/profile/profile",
    "pages/wrongbook/wrongbook"
  ],
  "tabBar": {
    "color": "#999",
    "selectedColor": "#1890ff",
    "list": [
      { "pagePath": "pages/index/index", "text": "刷题", "iconPath": "assets/tab-home.png", "selectedIconPath": "assets/tab-home-active.png" },
      { "pagePath": "pages/forum/forum", "text": "论坛", "iconPath": "assets/tab-forum.png", "selectedIconPath": "assets/tab-forum-active.png" },
      { "pagePath": "pages/chat/list", "text": "AI助手", "iconPath": "assets/tab-ai.png", "selectedIconPath": "assets/tab-ai-active.png" },
      { "pagePath": "pages/profile/profile", "text": "我的", "iconPath": "assets/tab-profile.png", "selectedIconPath": "assets/tab-profile-active.png" }
    ]
  },
  "window": {
    "navigationBarBackgroundColor": "#1890ff",
    "navigationBarTitleText": "数竞刷题",
    "navigationBarTextStyle": "white",
    "backgroundColor": "#f5f5f5"
  },
  "sitemapLocation": "sitemap.json"
}
```

**Step 2: 创建 app.js**

```javascript
// miniprogram/app.js
App({
  globalData: {
    baseUrl: 'https://your-server.com/api',
    token: '',
    userInfo: null,
  },

  onLaunch() {
    const token = wx.getStorageSync('token');
    if (token) {
      this.globalData.token = token;
      this.globalData.userInfo = wx.getStorageSync('userInfo');
    } else {
      this.login();
    }
  },

  login() {
    wx.login({
      success: (res) => {
        if (res.code) {
          wx.request({
            url: `${this.globalData.baseUrl}/auth/login`,
            method: 'POST',
            data: { code: res.code },
            success: (resp) => {
              if (resp.data.code === 0) {
                this.globalData.token = resp.data.data.token;
                this.globalData.userInfo = resp.data.data.user;
                wx.setStorageSync('token', resp.data.data.token);
                wx.setStorageSync('userInfo', resp.data.data.user);
              }
            },
          });
        }
      },
    });
  },
});
```

**Step 3: 创建 app.wxss**

```css
/* miniprogram/app.wxss */
page {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  font-size: 28rpx;
  color: #333;
  background-color: #f5f5f5;
}

.container {
  padding: 20rpx;
}

.card {
  background: #fff;
  border-radius: 16rpx;
  padding: 24rpx;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
}

.tag {
  display: inline-block;
  padding: 4rpx 16rpx;
  border-radius: 8rpx;
  font-size: 22rpx;
  margin-right: 12rpx;
}

.tag-algebra { background: #e6f7ff; color: #1890ff; }
.tag-geometry { background: #f6ffed; color: #52c41a; }
.tag-number_theory { background: #fff7e6; color: #fa8c16; }
.tag-combinatorics { background: #f9f0ff; color: #722ed1; }

.btn-primary {
  background: #1890ff;
  color: #fff;
  border-radius: 12rpx;
  padding: 16rpx 32rpx;
  text-align: center;
  font-size: 28rpx;
}

.difficulty-stars {
  color: #faad14;
  font-size: 24rpx;
}
```

**Step 4: 创建 project.config.json**

```json
{
  "description": "数学竞赛刷题小程序",
  "packOptions": { "ignore": [], "include": [] },
  "setting": {
    "urlCheck": true,
    "es6": true,
    "enhance": true,
    "postcss": true,
    "preloadBackgroundData": false,
    "minified": true,
    "newFeature": false,
    "coverView": true,
    "nodeModules": false,
    "autoAudits": false,
    "showShadowRootInWxmlPanel": true,
    "scopeDataCheck": false,
    "checkInvalidKey": true,
    "checkSiteMap": true,
    "uploadWithSourceMap": true,
    "compileHotReLoad": false,
    "babelSetting": { "ignore": [], "disablePlugins": [], "outputPath": "" }
  },
  "compileType": "miniprogram",
  "appid": "your-appid-here",
  "projectname": "math-competition",
  "condition": {}
}
```

**Step 5: 创建 sitemap.json**

```json
{
  "desc": "关于本文件的更多信息，请参考文档",
  "rules": [{ "action": "allow", "page": "*" }]
}
```

**Step 6: Commit**

```bash
git add miniprogram/app.js miniprogram/app.json miniprogram/app.wxss miniprogram/project.config.json miniprogram/sitemap.json
git commit -m "feat: initialize mini-program project structure"
```

---

### Task 13: 创建 API 请求封装

**Files:**
- Create: `miniprogram/services/api.js`

**Step 1: 创建统一请求封装**

```javascript
// miniprogram/services/api.js
const app = getApp();

function request(url, method, data) {
  return new Promise((resolve, reject) => {
    wx.request({
      url: `${app.globalData.baseUrl}${url}`,
      method,
      data,
      header: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${app.globalData.token}`,
      },
      success(res) {
        if (res.data.code === 0) {
          resolve(res.data.data);
        } else if (res.data.code === 401) {
          app.login();
          reject(new Error('请重新登录'));
        } else {
          reject(new Error(res.data.message));
        }
      },
      fail(err) {
        reject(err);
      },
    });
  });
}

module.exports = {
  // 题目
  getProblems: (params) => request('/problems?' + objectToQuery(params), 'GET'),
  getProblem: (id) => request(`/problems/${id}`, 'GET'),

  // 提交
  submitAnswer: (data) => request('/submissions', 'POST', data),
  getHistory: (params) => request('/submissions/history?' + objectToQuery(params), 'GET'),
  getWrongBook: (params) => request('/submissions/wrongbook?' + objectToQuery(params), 'GET'),

  // AI
  getAnalysis: (problemId) => request(`/ai/analyze/${problemId}`, 'GET'),
  getWeakPoints: () => request('/ai/weak-points', 'GET'),

  // 论坛
  getPosts: (params) => request('/posts?' + objectToQuery(params), 'GET'),
  getPost: (id) => request(`/posts/${id}`, 'GET'),
  createPost: (data) => request('/posts', 'POST', data),
  addComment: (id, data) => request(`/posts/${id}/comment`, 'POST', data),
  likePost: (id) => request(`/posts/${id}/like`, 'POST'),

  // 用户
  getProfile: () => request('/auth/profile', 'GET'),
  updateProfile: (data) => request('/auth/profile', 'PUT', data),
};

function objectToQuery(obj) {
  if (!obj) return '';
  return Object.keys(obj)
    .filter(k => obj[k] !== undefined && obj[k] !== null && obj[k] !== '')
    .map(k => `${encodeURIComponent(k)}=${encodeURIComponent(obj[k])}`)
    .join('&');
}
```

**Step 2: Commit**

```bash
git add miniprogram/services/api.js
git commit -m "feat: add unified API request wrapper for mini-program"
```

---

### Task 14: 首页 — 题目列表页

**Files:**
- Create: `miniprogram/pages/index/index.js`
- Create: `miniprogram/pages/index/index.wxml`
- Create: `miniprogram/pages/index/index.wxss`
- Create: `miniprogram/pages/index/index.json`

**Step 1: 创建页面逻辑**

```javascript
// miniprogram/pages/index/index.js
const api = require('../../services/api');

Page({
  data: {
    categories: [
      { key: '', label: '全部' },
      { key: 'algebra', label: '代数' },
      { key: 'geometry', label: '几何' },
      { key: 'number_theory', label: '数论' },
      { key: 'combinatorics', label: '组合' },
    ],
    levels: [
      { key: '', label: '全部' },
      { key: 'junior', label: '初中' },
      { key: 'senior', label: '高中' },
    ],
    selectedCategory: '',
    selectedLevel: '',
    selectedDifficulty: 0,
    problems: [],
    page: 1,
    total: 0,
    loading: false,
  },

  onLoad() {
    this.loadProblems();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, problems: [] });
    this.loadProblems().then(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (this.data.problems.length < this.data.total) {
      this.setData({ page: this.data.page + 1 });
      this.loadProblems();
    }
  },

  async loadProblems() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      const res = await api.getProblems({
        category: this.data.selectedCategory,
        level: this.data.selectedLevel,
        difficulty: this.data.selectedDifficulty || undefined,
        page: this.data.page,
      });
      this.setData({
        problems: this.data.page === 1 ? res.list : this.data.problems.concat(res.list),
        total: res.total,
      });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
    this.setData({ loading: false });
  },

  onCategoryTap(e) {
    this.setData({ selectedCategory: e.currentTarget.dataset.key, page: 1, problems: [] });
    this.loadProblems();
  },

  onLevelTap(e) {
    this.setData({ selectedLevel: e.currentTarget.dataset.key, page: 1, problems: [] });
    this.loadProblems();
  },

  onDifficultyTap(e) {
    const d = e.currentTarget.dataset.val;
    this.setData({ selectedDifficulty: this.data.selectedDifficulty === d ? 0 : d, page: 1, problems: [] });
    this.loadProblems();
  },

  goToProblem(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/problem/problem?id=${id}` });
  },
});
```

**Step 2: 创建页面模板**

```xml
<!-- miniprogram/pages/index/index.wxml -->
<view class="container">
  <!-- 分类筛选 -->
  <scroll-view scroll-x class="filter-bar">
    <view
      wx:for="{{categories}}" wx:key="key"
      class="filter-item {{selectedCategory === item.key ? 'active' : ''}}"
      data-key="{{item.key}}" bindtap="onCategoryTap"
    >{{item.label}}</view>
  </scroll-view>

  <!-- 级别筛选 -->
  <view class="filter-row">
    <view
      wx:for="{{levels}}" wx:key="key"
      class="filter-chip {{selectedLevel === item.key ? 'active' : ''}}"
      data-key="{{item.key}}" bindtap="onLevelTap"
    >{{item.label}}</view>

    <view class="difficulty-filter">
      <view
        wx:for="{{[1,2,3,4,5]}}" wx:key="*this"
        class="star {{selectedDifficulty >= item ? 'star-active' : ''}}"
        data-val="{{item}}" bindtap="onDifficultyTap"
      >★</view>
    </view>
  </view>

  <!-- 题目列表 -->
  <view class="problem-list">
    <view
      wx:for="{{problems}}" wx:key="_id"
      class="card problem-card" data-id="{{item._id}}" bindtap="goToProblem"
    >
      <view class="problem-title">
        <text class="{{item.solved ? (item.correct ? 'solved-correct' : 'solved-wrong') : ''}}">{{item.title}}</text>
      </view>
      <view class="problem-meta">
        <text class="tag tag-{{item.category}}">{{item.category}}</text>
        <text class="tag">{{item.level === 'junior' ? '初中' : '高中'}}</text>
        <text class="difficulty-stars">
          <text wx:for="{{item.difficulty}}" wx:for-item="s" wx:key="*this">★</text>
        </text>
      </view>
      <view wx:if="{{item.source}}" class="problem-source">{{item.source}}</view>
    </view>
  </view>

  <view wx:if="{{loading}}" class="loading">加载中...</view>
  <view wx:if="{{!loading && problems.length === 0}}" class="empty">暂无题目</view>
</view>
```

**Step 3: 创建页面样式**

```css
/* miniprogram/pages/index/index.wxss */
.filter-bar {
  white-space: nowrap;
  padding: 16rpx 0;
}

.filter-item {
  display: inline-block;
  padding: 12rpx 28rpx;
  margin-right: 16rpx;
  border-radius: 32rpx;
  background: #fff;
  font-size: 26rpx;
  color: #666;
}

.filter-item.active {
  background: #1890ff;
  color: #fff;
}

.filter-row {
  display: flex;
  align-items: center;
  padding: 12rpx 0;
  flex-wrap: wrap;
  gap: 12rpx;
}

.filter-chip {
  padding: 8rpx 24rpx;
  border-radius: 24rpx;
  background: #fff;
  font-size: 24rpx;
  color: #666;
}

.filter-chip.active {
  background: #1890ff;
  color: #fff;
}

.difficulty-filter {
  margin-left: auto;
  display: flex;
}

.star {
  font-size: 32rpx;
  color: #ddd;
  padding: 0 4rpx;
}

.star-active {
  color: #faad14;
}

.problem-card {
  padding: 24rpx;
}

.problem-title {
  font-size: 30rpx;
  font-weight: 500;
  margin-bottom: 12rpx;
  line-height: 1.5;
}

.solved-correct { color: #52c41a; }
.solved-wrong { color: #ff4d4f; }

.problem-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8rpx;
}

.problem-source {
  font-size: 22rpx;
  color: #999;
  margin-top: 8rpx;
}

.loading, .empty {
  text-align: center;
  padding: 40rpx;
  color: #999;
  font-size: 26rpx;
}
```

**Step 4: 创建页面配置**

```json
{
  "navigationBarTitleText": "数竞刷题",
  "enablePullDownRefresh": true
}
```

**Step 5: Commit**

```bash
git add miniprogram/pages/index/
git commit -m "feat: add problem list page with category/level/difficulty filters"
```

---

### Task 15: 题目详情页

**Files:**
- Create: `miniprogram/pages/problem/problem.js`
- Create: `miniprogram/pages/problem/problem.wxml`
- Create: `miniprogram/pages/problem/problem.wxss`
- Create: `miniprogram/pages/problem/problem.json`

**Step 1: 创建页面逻辑**

```javascript
// miniprogram/pages/problem/problem.js
const api = require('../../services/api');

Page({
  data: {
    problem: null,
    answer: '',
    submitted: false,
    isCorrect: null,
    showAnswer: false,
    aiAnalysis: '',
    aiLoading: false,
    startTime: 0,
  },

  onLoad(options) {
    this.setData({ startTime: Date.now() });
    this.loadProblem(options.id);
  },

  async loadProblem(id) {
    try {
      const problem = await api.getProblem(id);
      this.setData({ problem });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  onAnswerInput(e) {
    this.setData({ answer: e.detail.value });
  },

  onChoiceSelect(e) {
    this.setData({ answer: e.currentTarget.dataset.choice });
  },

  async onSubmit() {
    if (!this.data.answer) return wx.showToast({ title: '请输入答案', icon: 'none' });
    try {
      const timeSpent = Math.floor((Date.now() - this.data.startTime) / 1000);
      const res = await api.submitAnswer({
        problemId: this.data.problem._id,
        answer: this.data.answer,
        timeSpent,
      });
      this.setData({
        submitted: true,
        isCorrect: res.submission.isCorrect,
        showAnswer: true,
      });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  toggleAnswer() {
    this.setData({ showAnswer: !this.data.showAnswer });
  },

  async requestAiAnalysis() {
    this.setData({ aiLoading: true });
    try {
      const res = await api.getAnalysis(this.data.problem._id);
      this.setData({ aiAnalysis: res.analysis });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
    this.setData({ aiLoading: false });
  },

  goToChat() {
    wx.navigateTo({ url: `/pages/chat/chat?problemId=${this.data.problem._id}` });
  },

  goToDiscussion() {
    wx.navigateTo({ url: `/pages/forum/forum?problemId=${this.data.problem._id}` });
  },
});
```

**Step 2: 创建页面模板**

```xml
<!-- miniprogram/pages/problem/problem.wxml -->
<view class="container" wx:if="{{problem}}">
  <!-- 题目信息 -->
  <view class="card">
    <view class="problem-header">
      <text class="tag tag-{{problem.category}}">{{problem.category}}</text>
      <text class="tag">{{problem.level === 'junior' ? '初中' : '高中'}}</text>
      <text class="difficulty-stars">
        <text wx:for="{{problem.difficulty}}" wx:key="*this">★</text>
      </text>
    </view>
    <view class="problem-title">{{problem.title}}</view>
    <view class="problem-content">{{problem.content}}</view>
    <image wx:for="{{problem.images}}" wx:key="*this" src="{{item}}" mode="widthFix" class="problem-image" />
  </view>

  <!-- 答题区 -->
  <view class="card" wx:if="{{!submitted}}">
    <!-- 选择题 -->
    <view wx:if="{{problem.type === 'choice'}}">
      <view
        wx:for="{{problem.choices}}" wx:key="*this"
        class="choice-item {{answer === item ? 'choice-selected' : ''}}"
        data-choice="{{item}}" bindtap="onChoiceSelect"
      >
        <text class="choice-label">{{['A','B','C','D'][index]}}</text>
        <text>{{item}}</text>
      </view>
    </view>
    <!-- 填空/证明题 -->
    <view wx:else>
      <textarea
        class="answer-input"
        placeholder="{{problem.type === 'proof' ? '输入你的证明思路...' : '输入答案...'}}"
        value="{{answer}}"
        bindinput="onAnswerInput"
        auto-height
      />
    </view>
    <view class="btn-primary submit-btn" bindtap="onSubmit">提交答案</view>
  </view>

  <!-- 提交结果 -->
  <view class="card result-card" wx:if="{{submitted}}">
    <view wx:if="{{isCorrect === true}}" class="result-correct">回答正确</view>
    <view wx:elif="{{isCorrect === false}}" class="result-wrong">回答错误</view>
    <view wx:else class="result-proof">已提交，请对照答案自行检查</view>
  </view>

  <!-- 答案与解析 -->
  <view class="card" wx:if="{{submitted}}">
    <view class="section-title" bindtap="toggleAnswer">
      标准答案 <text class="toggle">{{showAnswer ? '收起' : '展开'}}</text>
    </view>
    <view wx:if="{{showAnswer}}" class="answer-content">{{problem.answer}}</view>
  </view>

  <!-- AI 解析 -->
  <view class="card">
    <view class="btn-primary ai-btn" bindtap="requestAiAnalysis" wx:if="{{!aiAnalysis && !aiLoading}}">
      AI 智能解析
    </view>
    <view wx:if="{{aiLoading}}" class="ai-loading">AI 正在分析中...</view>
    <view wx:if="{{aiAnalysis}}" class="ai-analysis">
      <view class="section-title">AI 解析</view>
      <view class="ai-content">{{aiAnalysis}}</view>
    </view>
  </view>

  <!-- 底部操作 -->
  <view class="bottom-actions">
    <view class="action-btn" bindtap="goToChat">AI 对话</view>
    <view class="action-btn" bindtap="goToDiscussion">讨论区</view>
  </view>
</view>
```

**Step 3: 创建页面样式**

```css
/* miniprogram/pages/problem/problem.wxss */
.problem-header {
  display: flex;
  align-items: center;
  margin-bottom: 16rpx;
  gap: 12rpx;
}

.problem-title {
  font-size: 34rpx;
  font-weight: 600;
  margin-bottom: 16rpx;
  line-height: 1.6;
}

.problem-content {
  font-size: 28rpx;
  line-height: 1.8;
  color: #444;
}

.problem-image {
  width: 100%;
  margin-top: 16rpx;
  border-radius: 8rpx;
}

.choice-item {
  display: flex;
  align-items: center;
  padding: 20rpx;
  margin-bottom: 12rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 12rpx;
  font-size: 28rpx;
}

.choice-item.choice-selected {
  border-color: #1890ff;
  background: #e6f7ff;
}

.choice-label {
  width: 48rpx;
  height: 48rpx;
  line-height: 48rpx;
  text-align: center;
  border-radius: 50%;
  background: #f0f0f0;
  margin-right: 16rpx;
  font-weight: 600;
}

.answer-input {
  width: 100%;
  min-height: 200rpx;
  padding: 16rpx;
  border: 2rpx solid #e8e8e8;
  border-radius: 12rpx;
  font-size: 28rpx;
  box-sizing: border-box;
}

.submit-btn {
  margin-top: 20rpx;
}

.result-correct { color: #52c41a; font-size: 32rpx; font-weight: 600; }
.result-wrong { color: #ff4d4f; font-size: 32rpx; font-weight: 600; }
.result-proof { color: #1890ff; font-size: 28rpx; }

.section-title {
  font-size: 30rpx;
  font-weight: 600;
  margin-bottom: 12rpx;
  display: flex;
  justify-content: space-between;
}

.toggle {
  color: #1890ff;
  font-weight: 400;
  font-size: 26rpx;
}

.answer-content, .ai-content {
  font-size: 28rpx;
  line-height: 1.8;
  color: #444;
}

.ai-btn {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.ai-loading {
  text-align: center;
  color: #999;
  padding: 20rpx;
}

.bottom-actions {
  display: flex;
  gap: 20rpx;
  padding: 20rpx 0;
}

.action-btn {
  flex: 1;
  text-align: center;
  padding: 20rpx;
  background: #fff;
  border-radius: 12rpx;
  color: #1890ff;
  font-size: 28rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
}
```

**Step 4: 创建页面配置**

```json
{
  "navigationBarTitleText": "题目详情"
}
```

**Step 5: Commit**

```bash
git add miniprogram/pages/problem/
git commit -m "feat: add problem detail page with answer submission and AI analysis"
```

---

### Task 16: 论坛页面

**Files:**
- Create: `miniprogram/pages/forum/forum.js`
- Create: `miniprogram/pages/forum/forum.wxml`
- Create: `miniprogram/pages/forum/forum.wxss`
- Create: `miniprogram/pages/forum/forum.json`
- Create: `miniprogram/pages/post/post.js`
- Create: `miniprogram/pages/post/post.wxml`
- Create: `miniprogram/pages/post/post.wxss`
- Create: `miniprogram/pages/post/post.json`
- Create: `miniprogram/pages/post/create.js`
- Create: `miniprogram/pages/post/create.wxml`
- Create: `miniprogram/pages/post/create.wxss`
- Create: `miniprogram/pages/post/create.json`

**Step 1: 论坛列表页逻辑**

```javascript
// miniprogram/pages/forum/forum.js
const api = require('../../services/api');

Page({
  data: {
    tabs: [
      { key: '', label: '全部' },
      { key: 'discussion', label: '讨论' },
      { key: 'solution', label: '题解' },
    ],
    sortOptions: [
      { key: 'newest', label: '最新' },
      { key: 'hot', label: '最热' },
    ],
    selectedTab: '',
    selectedSort: 'newest',
    problemId: null,
    posts: [],
    page: 1,
    total: 0,
    loading: false,
  },

  onLoad(options) {
    if (options.problemId) {
      this.setData({ problemId: options.problemId });
      wx.setNavigationBarTitle({ title: '题目讨论' });
    }
    this.loadPosts();
  },

  onPullDownRefresh() {
    this.setData({ page: 1, posts: [] });
    this.loadPosts().then(() => wx.stopPullDownRefresh());
  },

  onReachBottom() {
    if (this.data.posts.length < this.data.total) {
      this.setData({ page: this.data.page + 1 });
      this.loadPosts();
    }
  },

  async loadPosts() {
    if (this.data.loading) return;
    this.setData({ loading: true });
    try {
      const res = await api.getPosts({
        type: this.data.selectedTab,
        problemId: this.data.problemId,
        sort: this.data.selectedSort,
        page: this.data.page,
      });
      this.setData({
        posts: this.data.page === 1 ? res.list : this.data.posts.concat(res.list),
        total: res.total,
      });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
    this.setData({ loading: false });
  },

  onTabTap(e) {
    this.setData({ selectedTab: e.currentTarget.dataset.key, page: 1, posts: [] });
    this.loadPosts();
  },

  onSortTap(e) {
    this.setData({ selectedSort: e.currentTarget.dataset.key, page: 1, posts: [] });
    this.loadPosts();
  },

  goToPost(e) {
    wx.navigateTo({ url: `/pages/post/post?id=${e.currentTarget.dataset.id}` });
  },

  goToCreate() {
    const url = this.data.problemId
      ? `/pages/post/create?problemId=${this.data.problemId}`
      : '/pages/post/create';
    wx.navigateTo({ url });
  },
});
```

**Step 2: 论坛列表页模板**

```xml
<!-- miniprogram/pages/forum/forum.wxml -->
<view class="container">
  <view class="filter-row">
    <view
      wx:for="{{tabs}}" wx:key="key"
      class="filter-chip {{selectedTab === item.key ? 'active' : ''}}"
      data-key="{{item.key}}" bindtap="onTabTap"
    >{{item.label}}</view>
    <view class="sort-area">
      <view
        wx:for="{{sortOptions}}" wx:key="key"
        class="sort-btn {{selectedSort === item.key ? 'sort-active' : ''}}"
        data-key="{{item.key}}" bindtap="onSortTap"
      >{{item.label}}</view>
    </view>
  </view>

  <view wx:for="{{posts}}" wx:key="_id" class="card post-card" data-id="{{item._id}}" bindtap="goToPost">
    <view class="post-title">{{item.title}}</view>
    <view class="post-meta">
      <image class="avatar-small" src="{{item.authorId.avatar || '/assets/default-avatar.png'}}" />
      <text class="post-author">{{item.authorId.nickname}}</text>
      <text class="post-stats">{{item.likes}} 赞 · {{item.comments.length}} 评论</text>
    </view>
    <view class="post-preview">{{item.content}}</view>
  </view>

  <view wx:if="{{loading}}" class="loading">加载中...</view>
  <view wx:if="{{!loading && posts.length === 0}}" class="empty">暂无帖子</view>

  <view class="fab" bindtap="goToCreate">+</view>
</view>
```

**Step 3: 论坛列表页样式**

```css
/* miniprogram/pages/forum/forum.wxss */
.sort-area {
  margin-left: auto;
  display: flex;
  gap: 8rpx;
}

.sort-btn {
  font-size: 24rpx;
  color: #999;
  padding: 4rpx 12rpx;
}

.sort-btn.sort-active {
  color: #1890ff;
  font-weight: 600;
}

.post-card {
  padding: 24rpx;
}

.post-title {
  font-size: 30rpx;
  font-weight: 500;
  margin-bottom: 12rpx;
}

.post-meta {
  display: flex;
  align-items: center;
  gap: 12rpx;
  margin-bottom: 12rpx;
}

.avatar-small {
  width: 40rpx;
  height: 40rpx;
  border-radius: 50%;
}

.post-author {
  font-size: 24rpx;
  color: #666;
}

.post-stats {
  font-size: 22rpx;
  color: #999;
  margin-left: auto;
}

.post-preview {
  font-size: 26rpx;
  color: #666;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.fab {
  position: fixed;
  right: 40rpx;
  bottom: 200rpx;
  width: 96rpx;
  height: 96rpx;
  line-height: 96rpx;
  text-align: center;
  background: #1890ff;
  color: #fff;
  font-size: 48rpx;
  border-radius: 50%;
  box-shadow: 0 4rpx 16rpx rgba(24, 144, 255, 0.4);
}
```

**Step 4: 论坛列表页配置**

```json
{
  "navigationBarTitleText": "论坛",
  "enablePullDownRefresh": true
}
```

**Step 5: 帖子详情页逻辑**

```javascript
// miniprogram/pages/post/post.js
const api = require('../../services/api');

Page({
  data: {
    post: null,
    commentText: '',
  },

  onLoad(options) {
    this.loadPost(options.id);
  },

  async loadPost(id) {
    try {
      const post = await api.getPost(id);
      this.setData({ post });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  onCommentInput(e) {
    this.setData({ commentText: e.detail.value });
  },

  async submitComment() {
    if (!this.data.commentText.trim()) return;
    try {
      const post = await api.addComment(this.data.post._id, { content: this.data.commentText });
      this.setData({ post, commentText: '' });
      wx.showToast({ title: '评论成功', icon: 'success' });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  async onLike() {
    try {
      const res = await api.likePost(this.data.post._id);
      this.setData({ 'post.likes': res.likes });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },
});
```

**Step 6: 帖子详情页模板**

```xml
<!-- miniprogram/pages/post/post.wxml -->
<view class="container" wx:if="{{post}}">
  <view class="card">
    <view class="post-detail-title">{{post.title}}</view>
    <view class="post-meta">
      <image class="avatar-small" src="{{post.authorId.avatar || '/assets/default-avatar.png'}}" />
      <text class="post-author">{{post.authorId.nickname}}</text>
    </view>
    <view class="post-body">{{post.content}}</view>
    <image wx:for="{{post.images}}" wx:key="*this" src="{{item}}" mode="widthFix" class="post-image" />
    <view class="like-bar" bindtap="onLike">
      <text>{{post.likes}} 赞</text>
    </view>
  </view>

  <!-- 评论列表 -->
  <view class="card" wx:if="{{post.comments.length > 0}}">
    <view class="section-title">评论 ({{post.comments.length}})</view>
    <view wx:for="{{post.comments}}" wx:key="_id" class="comment-item">
      <view class="comment-header">
        <image class="avatar-tiny" src="{{item.authorId.avatar || '/assets/default-avatar.png'}}" />
        <text class="comment-author">{{item.authorId.nickname}}</text>
      </view>
      <view class="comment-content">{{item.content}}</view>
    </view>
  </view>

  <!-- 评论输入 -->
  <view class="comment-bar">
    <input class="comment-input" placeholder="写评论..." value="{{commentText}}" bindinput="onCommentInput" confirm-type="send" bindconfirm="submitComment" />
    <view class="comment-send" bindtap="submitComment">发送</view>
  </view>
</view>
```

**Step 7: 帖子详情页样式**

```css
/* miniprogram/pages/post/post.wxss */
.post-detail-title {
  font-size: 36rpx;
  font-weight: 600;
  margin-bottom: 16rpx;
}

.post-body {
  font-size: 28rpx;
  line-height: 1.8;
  color: #444;
  margin: 16rpx 0;
}

.post-image {
  width: 100%;
  border-radius: 8rpx;
  margin-top: 12rpx;
}

.like-bar {
  padding: 16rpx 0 0;
  color: #1890ff;
  font-size: 26rpx;
}

.comment-item {
  padding: 16rpx 0;
  border-bottom: 1rpx solid #f0f0f0;
}

.comment-header {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-bottom: 8rpx;
}

.avatar-tiny {
  width: 32rpx;
  height: 32rpx;
  border-radius: 50%;
}

.comment-author {
  font-size: 24rpx;
  color: #666;
}

.comment-content {
  font-size: 26rpx;
  color: #333;
  padding-left: 40rpx;
}

.comment-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  padding: 16rpx 20rpx;
  background: #fff;
  border-top: 1rpx solid #e8e8e8;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
}

.comment-input {
  flex: 1;
  height: 64rpx;
  padding: 0 20rpx;
  background: #f5f5f5;
  border-radius: 32rpx;
  font-size: 26rpx;
}

.comment-send {
  margin-left: 16rpx;
  color: #1890ff;
  font-size: 28rpx;
}
```

**Step 8: 帖子详情页配置**

```json
{
  "navigationBarTitleText": "帖子详情"
}
```

**Step 9: 发帖页逻辑**

```javascript
// miniprogram/pages/post/create.js
const api = require('../../services/api');

Page({
  data: {
    type: 'discussion',
    problemId: null,
    title: '',
    content: '',
    images: [],
  },

  onLoad(options) {
    if (options.problemId) {
      this.setData({ problemId: options.problemId, type: 'solution' });
    }
  },

  onTitleInput(e) { this.setData({ title: e.detail.value }); },
  onContentInput(e) { this.setData({ content: e.detail.value }); },

  onTypeTap(e) {
    this.setData({ type: e.currentTarget.dataset.type });
  },

  chooseImage() {
    wx.chooseMedia({
      count: 9 - this.data.images.length,
      mediaType: ['image'],
      success: (res) => {
        const newImages = res.tempFiles.map(f => f.tempFilePath);
        this.setData({ images: this.data.images.concat(newImages) });
      },
    });
  },

  removeImage(e) {
    const idx = e.currentTarget.dataset.idx;
    const images = this.data.images.filter((_, i) => i !== idx);
    this.setData({ images });
  },

  async submit() {
    if (!this.data.title.trim() || !this.data.content.trim()) {
      return wx.showToast({ title: '请填写标题和内容', icon: 'none' });
    }
    try {
      // TODO: 上传图片到服务器获取 URL，此处简化
      await api.createPost({
        type: this.data.type,
        problemId: this.data.problemId,
        title: this.data.title,
        content: this.data.content,
        images: this.data.images,
      });
      wx.showToast({ title: '发布成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 1500);
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },
});
```

**Step 10: 发帖页模板**

```xml
<!-- miniprogram/pages/post/create.wxml -->
<view class="container">
  <view class="card">
    <view class="type-selector" wx:if="{{!problemId}}">
      <view class="filter-chip {{type === 'discussion' ? 'active' : ''}}" data-type="discussion" bindtap="onTypeTap">讨论</view>
      <view class="filter-chip {{type === 'solution' ? 'active' : ''}}" data-type="solution" bindtap="onTypeTap">题解</view>
    </view>

    <input class="title-input" placeholder="标题" value="{{title}}" bindinput="onTitleInput" />
    <textarea class="content-input" placeholder="写下你的想法... (支持 LaTeX 公式)" value="{{content}}" bindinput="onContentInput" auto-height />

    <view class="image-grid">
      <image wx:for="{{images}}" wx:key="*this" src="{{item}}" class="preview-image" data-idx="{{index}}" bindlongpress="removeImage" />
      <view wx:if="{{images.length < 9}}" class="add-image" bindtap="chooseImage">+</view>
    </view>
  </view>

  <view class="btn-primary" bindtap="submit">发布</view>
</view>
```

**Step 11: 发帖页样式**

```css
/* miniprogram/pages/post/create.wxss */
.type-selector {
  display: flex;
  gap: 16rpx;
  margin-bottom: 20rpx;
}

.title-input {
  font-size: 32rpx;
  font-weight: 600;
  padding: 16rpx 0;
  border-bottom: 1rpx solid #e8e8e8;
  margin-bottom: 16rpx;
}

.content-input {
  width: 100%;
  min-height: 300rpx;
  font-size: 28rpx;
  line-height: 1.8;
  box-sizing: border-box;
}

.image-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
  margin-top: 20rpx;
}

.preview-image {
  width: 200rpx;
  height: 200rpx;
  border-radius: 8rpx;
}

.add-image {
  width: 200rpx;
  height: 200rpx;
  border: 2rpx dashed #ddd;
  border-radius: 8rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 64rpx;
  color: #ddd;
}
```

**Step 12: 发帖页配置**

```json
{
  "navigationBarTitleText": "发帖"
}
```

**Step 13: Commit**

```bash
git add miniprogram/pages/forum/ miniprogram/pages/post/
git commit -m "feat: add forum list, post detail, and create post pages"
```

---

### Task 17: AI 对话页面

**Files:**
- Create: `miniprogram/pages/chat/list.js`
- Create: `miniprogram/pages/chat/list.wxml`
- Create: `miniprogram/pages/chat/list.wxss`
- Create: `miniprogram/pages/chat/list.json`
- Create: `miniprogram/pages/chat/chat.js`
- Create: `miniprogram/pages/chat/chat.wxml`
- Create: `miniprogram/pages/chat/chat.wxss`
- Create: `miniprogram/pages/chat/chat.json`

**Step 1: 对话列表页逻辑**

```javascript
// miniprogram/pages/chat/list.js
const api = require('../../services/api');

Page({
  data: {
    sessions: [],
  },

  onShow() {
    this.loadSessions();
  },

  async loadSessions() {
    try {
      const sessions = await api.getChatSessions();
      this.setData({ sessions });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  goToChat(e) {
    const id = e.currentTarget.dataset.id;
    wx.navigateTo({ url: `/pages/chat/chat?sessionId=${id}` });
  },

  newChat() {
    wx.navigateTo({ url: '/pages/chat/chat' });
  },
});
```

**Step 2: 对话列表页模板**

```xml
<!-- miniprogram/pages/chat/list.wxml -->
<view class="container">
  <view wx:for="{{sessions}}" wx:key="_id" class="card session-card" data-id="{{item._id}}" bindtap="goToChat">
    <view class="session-title">{{item.problemId ? '题目讨论' : '自由问答'}}</view>
    <view class="session-preview">{{item.messages[item.messages.length - 1].content}}</view>
    <view class="session-time">{{item.updatedAt}}</view>
  </view>

  <view wx:if="{{sessions.length === 0}}" class="empty">暂无对话记录</view>
  <view class="fab" bindtap="newChat">+</view>
</view>
```

**Step 3: 对话列表页样式**

```css
/* miniprogram/pages/chat/list.wxss */
.session-card { padding: 24rpx; }
.session-title { font-size: 30rpx; font-weight: 500; margin-bottom: 8rpx; }
.session-preview {
  font-size: 26rpx; color: #666;
  overflow: hidden; text-overflow: ellipsis;
  white-space: nowrap;
}
.session-time { font-size: 22rpx; color: #999; margin-top: 8rpx; }
.fab {
  position: fixed; right: 40rpx; bottom: 200rpx;
  width: 96rpx; height: 96rpx; line-height: 96rpx;
  text-align: center; background: linear-gradient(135deg, #667eea, #764ba2);
  color: #fff; font-size: 48rpx; border-radius: 50%;
  box-shadow: 0 4rpx 16rpx rgba(102, 126, 234, 0.4);
}
```

**Step 4: 对话列表页配置**

```json
{
  "navigationBarTitleText": "AI 助手"
}
```

**Step 5: 对话页逻辑 (WebSocket)**

```javascript
// miniprogram/pages/chat/chat.js
const app = getApp();

Page({
  data: {
    messages: [],
    inputText: '',
    sessionId: null,
    problemId: null,
    connected: false,
    sending: false,
  },

  onLoad(options) {
    this.setData({
      sessionId: options.sessionId || null,
      problemId: options.problemId || null,
    });
    this.connectSocket();
  },

  onUnload() {
    if (this.socketTask) this.socketTask.close();
  },

  connectSocket() {
    const url = app.globalData.baseUrl.replace(/^http/, 'ws').replace('/api', '');
    this.socketTask = wx.connectSocket({
      url: `${url}/socket.io/?EIO=4&transport=websocket`,
      header: { Authorization: `Bearer ${app.globalData.token}` },
    });

    this.socketTask.onOpen(() => {
      this.setData({ connected: true });
      // 发送 start_chat 事件
      this.sendSocketEvent('start_chat', {
        sessionId: this.data.sessionId,
        problemId: this.data.problemId,
      });
    });

    this.socketTask.onMessage((res) => {
      try {
        const data = JSON.parse(res.data);
        if (data.event === 'chat_started') {
          this.setData({ sessionId: data.data.sessionId, messages: data.data.messages || [] });
        } else if (data.event === 'ai_reply') {
          const messages = this.data.messages.concat([{ role: 'assistant', content: data.data.content }]);
          this.setData({ messages, sending: false });
          this.scrollToBottom();
        } else if (data.event === 'error') {
          wx.showToast({ title: data.data.message, icon: 'none' });
          this.setData({ sending: false });
        }
      } catch (e) {}
    });

    this.socketTask.onClose(() => {
      this.setData({ connected: false });
    });
  },

  sendSocketEvent(event, data) {
    if (this.socketTask) {
      this.socketTask.send({ data: JSON.stringify({ event, data }) });
    }
  },

  onInput(e) {
    this.setData({ inputText: e.detail.value });
  },

  sendMessage() {
    const content = this.data.inputText.trim();
    if (!content || this.data.sending) return;

    const messages = this.data.messages.concat([{ role: 'user', content }]);
    this.setData({ messages, inputText: '', sending: true });
    this.scrollToBottom();

    this.sendSocketEvent('send_message', { content });
  },

  scrollToBottom() {
    wx.pageScrollTo({ scrollTop: 99999, duration: 300 });
  },
});
```

**Step 6: 对话页模板**

```xml
<!-- miniprogram/pages/chat/chat.wxml -->
<view class="chat-container">
  <scroll-view scroll-y class="message-list" scroll-into-view="msg-{{messages.length - 1}}">
    <view wx:for="{{messages}}" wx:key="index" id="msg-{{index}}" class="message {{item.role === 'user' ? 'message-user' : 'message-ai'}}">
      <view class="bubble {{item.role === 'user' ? 'bubble-user' : 'bubble-ai'}}">
        {{item.content}}
      </view>
    </view>
    <view wx:if="{{sending}}" class="message message-ai">
      <view class="bubble bubble-ai typing">AI 思考中...</view>
    </view>
  </scroll-view>

  <view class="input-bar">
    <input class="chat-input" placeholder="输入问题..." value="{{inputText}}" bindinput="onInput" confirm-type="send" bindconfirm="sendMessage" />
    <view class="send-btn {{inputText ? 'send-active' : ''}}" bindtap="sendMessage">发送</view>
  </view>
</view>
```

**Step 7: 对话页样式**

```css
/* miniprogram/pages/chat/chat.wxss */
.chat-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
}

.message-list {
  flex: 1;
  padding: 20rpx;
  padding-bottom: 120rpx;
}

.message {
  display: flex;
  margin-bottom: 20rpx;
}

.message-user { justify-content: flex-end; }
.message-ai { justify-content: flex-start; }

.bubble {
  max-width: 75%;
  padding: 20rpx 24rpx;
  border-radius: 16rpx;
  font-size: 28rpx;
  line-height: 1.6;
  word-break: break-all;
}

.bubble-user {
  background: #1890ff;
  color: #fff;
  border-bottom-right-radius: 4rpx;
}

.bubble-ai {
  background: #fff;
  color: #333;
  border-bottom-left-radius: 4rpx;
  box-shadow: 0 2rpx 8rpx rgba(0, 0, 0, 0.06);
}

.typing { color: #999; }

.input-bar {
  display: flex;
  align-items: center;
  padding: 16rpx 20rpx;
  background: #fff;
  border-top: 1rpx solid #e8e8e8;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
}

.chat-input {
  flex: 1;
  height: 72rpx;
  padding: 0 24rpx;
  background: #f5f5f5;
  border-radius: 36rpx;
  font-size: 28rpx;
}

.send-btn {
  margin-left: 16rpx;
  padding: 12rpx 24rpx;
  font-size: 28rpx;
  color: #ccc;
}

.send-active { color: #1890ff; font-weight: 600; }
```

**Step 8: 对话页配置**

```json
{
  "navigationBarTitleText": "AI 对话"
}
```

**Step 9: 在 api.js 中补充 getChatSessions**

在 `miniprogram/services/api.js` 的 module.exports 中添加：

```javascript
getChatSessions: () => request('/chat/sessions', 'GET'),
```

同时在后端添加对应路由（在 `server/src/routes/` 中新建 `chat.js`）：

```javascript
// server/src/routes/chat.js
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
```

在 `app.js` 路由注册中添加：
```javascript
app.use('/api/chat', require('./routes/chat'));
```

**Step 10: Commit**

```bash
git add miniprogram/pages/chat/ miniprogram/services/api.js server/src/routes/chat.js server/src/app.js
git commit -m "feat: add AI chat list and real-time chat pages with WebSocket"
```

---

### Task 18: 个人中心页面

**Files:**
- Create: `miniprogram/pages/profile/profile.js`
- Create: `miniprogram/pages/profile/profile.wxml`
- Create: `miniprogram/pages/profile/profile.wxss`
- Create: `miniprogram/pages/profile/profile.json`

**Step 1: 页面逻辑**

```javascript
// miniprogram/pages/profile/profile.js
const api = require('../../services/api');

Page({
  data: {
    user: null,
    stats: null,
  },

  onShow() {
    this.loadProfile();
  },

  async loadProfile() {
    try {
      const user = await api.getProfile();
      this.setData({ user, stats: user.stats });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  goToWrongBook() {
    wx.navigateTo({ url: '/pages/wrongbook/wrongbook' });
  },

  goToHistory() {
    wx.navigateTo({ url: '/pages/wrongbook/wrongbook?tab=history' });
  },

  async analyzeWeakPoints() {
    wx.showLoading({ title: '分析中...' });
    try {
      const result = await api.getWeakPoints();
      this.setData({ 'stats.weakPoints': result.weakPoints });
      wx.hideLoading();
      wx.showModal({
        title: '薄弱点分析',
        content: `薄弱知识点：${result.weakPoints.join('、')}\n\n${result.suggestions}`,
        showCancel: false,
      });
    } catch (e) {
      wx.hideLoading();
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },
});
```

**Step 2: 页面模板**

```xml
<!-- miniprogram/pages/profile/profile.wxml -->
<view class="container" wx:if="{{user}}">
  <!-- 用户信息 -->
  <view class="card user-card">
    <image class="avatar" src="{{user.avatar || '/assets/default-avatar.png'}}" />
    <view class="user-info">
      <view class="nickname">{{user.nickname}}</view>
      <view class="grade">{{user.grade || '未设置年级'}}</view>
    </view>
  </view>

  <!-- 刷题统计 -->
  <view class="card stats-card">
    <view class="stat-item">
      <view class="stat-num">{{stats.totalSolved || 0}}</view>
      <view class="stat-label">已解题</view>
    </view>
    <view class="stat-item">
      <view class="stat-num">{{stats.streak || 0}}</view>
      <view class="stat-label">连续天数</view>
    </view>
    <view class="stat-item">
      <view class="stat-num">{{stats.weakPoints.length || 0}}</view>
      <view class="stat-label">薄弱点</view>
    </view>
  </view>

  <!-- 薄弱知识点 -->
  <view class="card" wx:if="{{stats.weakPoints && stats.weakPoints.length > 0}}">
    <view class="section-title">薄弱知识点</view>
    <view class="weak-tags">
      <text wx:for="{{stats.weakPoints}}" wx:key="*this" class="tag tag-weak">{{item}}</text>
    </view>
  </view>

  <!-- 功能入口 -->
  <view class="menu-list">
    <view class="card menu-item" bindtap="goToWrongBook">
      <text>错题本</text>
      <text class="menu-arrow">›</text>
    </view>
    <view class="card menu-item" bindtap="goToHistory">
      <text>做题记录</text>
      <text class="menu-arrow">›</text>
    </view>
    <view class="card menu-item" bindtap="analyzeWeakPoints">
      <text>AI 薄弱点分析</text>
      <text class="menu-arrow">›</text>
    </view>
  </view>
</view>
```

**Step 3: 页面样式**

```css
/* miniprogram/pages/profile/profile.wxss */
.user-card {
  display: flex;
  align-items: center;
  padding: 32rpx 24rpx;
}

.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  margin-right: 24rpx;
}

.nickname {
  font-size: 34rpx;
  font-weight: 600;
  margin-bottom: 8rpx;
}

.grade {
  font-size: 24rpx;
  color: #999;
}

.stats-card {
  display: flex;
  justify-content: space-around;
  padding: 32rpx;
}

.stat-item {
  text-align: center;
}

.stat-num {
  font-size: 40rpx;
  font-weight: 700;
  color: #1890ff;
}

.stat-label {
  font-size: 22rpx;
  color: #999;
  margin-top: 8rpx;
}

.weak-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 12rpx;
}

.tag-weak {
  background: #fff1f0;
  color: #ff4d4f;
}

.menu-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 28rpx 24rpx;
  margin-bottom: 4rpx;
}

.menu-arrow {
  color: #ccc;
  font-size: 36rpx;
}
```

**Step 4: 页面配置**

```json
{
  "navigationBarTitleText": "我的"
}
```

**Step 5: Commit**

```bash
git add miniprogram/pages/profile/
git commit -m "feat: add profile page with stats and weak-point analysis"
```

---

### Task 19: 错题本页面

**Files:**
- Create: `miniprogram/pages/wrongbook/wrongbook.js`
- Create: `miniprogram/pages/wrongbook/wrongbook.wxml`
- Create: `miniprogram/pages/wrongbook/wrongbook.wxss`
- Create: `miniprogram/pages/wrongbook/wrongbook.json`

**Step 1: 页面逻辑**

```javascript
// miniprogram/pages/wrongbook/wrongbook.js
const api = require('../../services/api');

Page({
  data: {
    tab: 'wrong',
    categories: [
      { key: '', label: '全部' },
      { key: 'algebra', label: '代数' },
      { key: 'geometry', label: '几何' },
      { key: 'number_theory', label: '数论' },
      { key: 'combinatorics', label: '组合' },
    ],
    selectedCategory: '',
    wrongBook: {},
    history: [],
    historyPage: 1,
    historyTotal: 0,
  },

  onLoad(options) {
    if (options.tab === 'history') {
      this.setData({ tab: 'history' });
      this.loadHistory();
    } else {
      this.loadWrongBook();
    }
  },

  onTabTap(e) {
    const tab = e.currentTarget.dataset.tab;
    this.setData({ tab });
    if (tab === 'wrong') this.loadWrongBook();
    else this.loadHistory();
  },

  async loadWrongBook() {
    try {
      const data = await api.getWrongBook({ category: this.data.selectedCategory });
      this.setData({ wrongBook: data });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  async loadHistory() {
    try {
      const res = await api.getHistory({ page: this.data.historyPage });
      this.setData({
        history: this.data.historyPage === 1 ? res.list : this.data.history.concat(res.list),
        historyTotal: res.total,
      });
    } catch (e) {
      wx.showToast({ title: e.message, icon: 'none' });
    }
  },

  onCategoryTap(e) {
    this.setData({ selectedCategory: e.currentTarget.dataset.key });
    this.loadWrongBook();
  },

  onReachBottom() {
    if (this.data.tab === 'history' && this.data.history.length < this.data.historyTotal) {
      this.setData({ historyPage: this.data.historyPage + 1 });
      this.loadHistory();
    }
  },

  goToProblem(e) {
    wx.navigateTo({ url: `/pages/problem/problem?id=${e.currentTarget.dataset.id}` });
  },
});
```

**Step 2: 页面模板**

```xml
<!-- miniprogram/pages/wrongbook/wrongbook.wxml -->
<view class="container">
  <view class="tab-bar">
    <view class="tab {{tab === 'wrong' ? 'tab-active' : ''}}" data-tab="wrong" bindtap="onTabTap">错题本</view>
    <view class="tab {{tab === 'history' ? 'tab-active' : ''}}" data-tab="history" bindtap="onTabTap">做题记录</view>
  </view>

  <!-- 错题本 -->
  <view wx:if="{{tab === 'wrong'}}">
    <scroll-view scroll-x class="filter-bar">
      <view
        wx:for="{{categories}}" wx:key="key"
        class="filter-item {{selectedCategory === item.key ? 'active' : ''}}"
        data-key="{{item.key}}" bindtap="onCategoryTap"
      >{{item.label}}</view>
    </scroll-view>

    <block wx:for="{{wrongBook}}" wx:for-index="cat" wx:for-item="items" wx:key="cat">
      <view class="category-header">{{cat}}</view>
      <view wx:for="{{items}}" wx:key="_id" class="card problem-card" data-id="{{item.problemId._id}}" bindtap="goToProblem">
        <view class="problem-title">{{item.problemId.title}}</view>
        <view class="problem-meta">
          <text class="difficulty-stars">
            <text wx:for="{{item.problemId.difficulty}}" wx:for-item="s" wx:key="*this">★</text>
          </text>
          <text class="wrong-date">{{item.createdAt}}</text>
        </view>
      </view>
    </block>
  </view>

  <!-- 做题记录 -->
  <view wx:if="{{tab === 'history'}}">
    <view wx:for="{{history}}" wx:key="_id" class="card problem-card" data-id="{{item.problemId._id}}" bindtap="goToProblem">
      <view class="problem-title">{{item.problemId.title}}</view>
      <view class="problem-meta">
        <text class="{{item.isCorrect ? 'result-correct' : 'result-wrong'}}">{{item.isCorrect ? '正确' : item.isCorrect === false ? '错误' : '待检查'}}</text>
        <text class="history-time">用时 {{item.timeSpent}}s</text>
      </view>
    </view>
  </view>

  <view wx:if="{{tab === 'wrong' && Object.keys(wrongBook).length === 0}}" class="empty">暂无错题</view>
  <view wx:if="{{tab === 'history' && history.length === 0}}" class="empty">暂无记录</view>
</view>
```

**Step 3: 页面样式**

```css
/* miniprogram/pages/wrongbook/wrongbook.wxss */
.tab-bar {
  display: flex;
  background: #fff;
  margin-bottom: 20rpx;
  border-radius: 16rpx;
  overflow: hidden;
}

.tab {
  flex: 1;
  text-align: center;
  padding: 20rpx;
  font-size: 28rpx;
  color: #666;
}

.tab-active {
  color: #1890ff;
  font-weight: 600;
  border-bottom: 4rpx solid #1890ff;
}

.category-header {
  font-size: 28rpx;
  font-weight: 600;
  color: #666;
  padding: 16rpx 0 8rpx;
}

.wrong-date, .history-time {
  font-size: 22rpx;
  color: #999;
  margin-left: auto;
}
```

**Step 4: 页面配置**

```json
{
  "navigationBarTitleText": "错题本"
}
```

**Step 5: Commit**

```bash
git add miniprogram/pages/wrongbook/
git commit -m "feat: add wrong-book and history pages"
```

---

## Phase 5: 集成与收尾

### Task 20: LaTeX 渲染组件

**Files:**
- Create: `miniprogram/components/latex-render/latex-render.js`
- Create: `miniprogram/components/latex-render/latex-render.wxml`
- Create: `miniprogram/components/latex-render/latex-render.wxss`
- Create: `miniprogram/components/latex-render/latex-render.json`

**Step 1: 组件逻辑**

使用服务端 SVG 渲染兜底方案。简单公式用正则提取并用 rich-text 展示，复杂公式请求服务端转 SVG。

```javascript
// miniprogram/components/latex-render/latex-render.js
const app = getApp();

Component({
  properties: {
    content: { type: String, value: '' },
  },

  observers: {
    content(val) {
      if (val) this.parseContent(val);
    },
  },

  data: {
    nodes: [],
  },

  methods: {
    parseContent(text) {
      // 将 LaTeX 公式 $...$ 和 $$...$$ 分离出来
      const parts = [];
      const regex = /(\$\$[\s\S]+?\$\$|\$[^$]+?\$)/g;
      let lastIndex = 0;
      let match;

      while ((match = regex.exec(text)) !== null) {
        if (match.index > lastIndex) {
          parts.push({ type: 'text', content: text.slice(lastIndex, match.index) });
        }
        const formula = match[1].replace(/^\$+|\$+$/g, '');
        const isBlock = match[1].startsWith('$$');
        parts.push({ type: 'latex', content: formula, block: isBlock });
        lastIndex = regex.lastIndex;
      }

      if (lastIndex < text.length) {
        parts.push({ type: 'text', content: text.slice(lastIndex) });
      }

      // 对 LaTeX 部分请求服务端 SVG
      const promises = parts.map(async (part) => {
        if (part.type === 'latex') {
          try {
            const svgUrl = `${app.globalData.baseUrl}/latex/render?formula=${encodeURIComponent(part.content)}`;
            part.svgUrl = svgUrl;
          } catch (e) {
            part.fallback = part.content;
          }
        }
        return part;
      });

      Promise.all(promises).then((nodes) => {
        this.setData({ nodes });
      });
    },
  },
});
```

**Step 2: 组件模板**

```xml
<!-- miniprogram/components/latex-render/latex-render.wxml -->
<view class="latex-container">
  <block wx:for="{{nodes}}" wx:key="index">
    <text wx:if="{{item.type === 'text'}}">{{item.content}}</text>
    <view wx:elif="{{item.type === 'latex' && item.svgUrl}}" class="{{item.block ? 'latex-block' : 'latex-inline'}}">
      <image src="{{item.svgUrl}}" mode="widthFix" class="latex-image" />
    </view>
    <text wx:elif="{{item.type === 'latex'}}" class="latex-fallback">{{item.fallback || item.content}}</text>
  </block>
</view>
```

**Step 3: 组件样式**

```css
/* miniprogram/components/latex-render/latex-render.wxss */
.latex-container {
  line-height: 1.8;
  font-size: 28rpx;
}

.latex-inline {
  display: inline-block;
  vertical-align: middle;
}

.latex-block {
  display: block;
  text-align: center;
  margin: 16rpx 0;
}

.latex-image {
  max-width: 100%;
}

.latex-fallback {
  font-family: 'Courier New', monospace;
  background: #f5f5f5;
  padding: 4rpx 8rpx;
  border-radius: 4rpx;
  font-size: 24rpx;
}
```

**Step 4: 组件配置**

```json
{
  "component": true
}
```

**Step 5: 后端 LaTeX 转 SVG 路由**

```javascript
// server/src/routes/latex.js
const router = require('express').Router();
const { execSync } = require('child_process');

router.get('/render', (req, res) => {
  const { formula } = req.query;
  if (!formula) return res.status(400).json({ code: 400, message: '缺少 formula 参数' });

  // 简单方案：返回一个包含公式文本的 SVG
  // 生产环境建议使用 mathjax-node 或 KaTeX 服务端渲染
  const escaped = formula.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="auto" height="40">
    <text y="30" font-family="serif" font-size="20">${escaped}</text>
  </svg>`;

  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(svg);
});

module.exports = router;
```

在 `app.js` 中注册：
```javascript
app.use('/api/latex', require('./routes/latex'));
```

**Step 6: Commit**

```bash
git add miniprogram/components/latex-render/ server/src/routes/latex.js server/src/app.js
git commit -m "feat: add LaTeX render component and server-side SVG endpoint"
```

---

### Task 21: 题目卡片和评论公共组件

**Files:**
- Create: `miniprogram/components/problem-card/problem-card.js`
- Create: `miniprogram/components/problem-card/problem-card.wxml`
- Create: `miniprogram/components/problem-card/problem-card.wxss`
- Create: `miniprogram/components/problem-card/problem-card.json`
- Create: `miniprogram/components/comment/comment.js`
- Create: `miniprogram/components/comment/comment.wxml`
- Create: `miniprogram/components/comment/comment.wxss`
- Create: `miniprogram/components/comment/comment.json`

**Step 1: 题目卡片组件**

```javascript
// miniprogram/components/problem-card/problem-card.js
Component({
  properties: {
    problem: { type: Object, value: {} },
    showStatus: { type: Boolean, value: true },
  },
  methods: {
    onTap() {
      this.triggerEvent('tap', { id: this.data.problem._id });
    },
  },
});
```

```xml
<!-- miniprogram/components/problem-card/problem-card.wxml -->
<view class="card problem-card" bindtap="onTap">
  <view class="problem-title">
    <text class="{{problem.solved ? (problem.correct ? 'solved-correct' : 'solved-wrong') : ''}}">{{problem.title}}</text>
  </view>
  <view class="problem-meta">
    <text class="tag tag-{{problem.category}}">{{problem.category}}</text>
    <text class="tag">{{problem.level === 'junior' ? '初中' : '高中'}}</text>
    <text class="difficulty-stars">
      <text wx:for="{{problem.difficulty}}" wx:for-item="s" wx:key="*this">★</text>
    </text>
  </view>
  <view wx:if="{{problem.source}}" class="problem-source">{{problem.source}}</view>
</view>
```

```css
/* miniprogram/components/problem-card/problem-card.wxss */
.problem-card { padding: 24rpx; }
.problem-title { font-size: 30rpx; font-weight: 500; margin-bottom: 12rpx; line-height: 1.5; }
.solved-correct { color: #52c41a; }
.solved-wrong { color: #ff4d4f; }
.problem-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 8rpx; }
.problem-source { font-size: 22rpx; color: #999; margin-top: 8rpx; }
```

```json
{
  "component": true
}
```

**Step 2: 评论组件**

```javascript
// miniprogram/components/comment/comment.js
Component({
  properties: {
    comments: { type: Array, value: [] },
  },
  data: {
    inputText: '',
  },
  methods: {
    onInput(e) {
      this.setData({ inputText: e.detail.value });
    },
    submit() {
      if (!this.data.inputText.trim()) return;
      this.triggerEvent('submit', { content: this.data.inputText });
      this.setData({ inputText: '' });
    },
  },
});
```

```xml
<!-- miniprogram/components/comment/comment.wxml -->
<view class="comment-section">
  <view wx:for="{{comments}}" wx:key="_id" class="comment-item">
    <view class="comment-header">
      <image class="avatar-tiny" src="{{item.authorId.avatar || '/assets/default-avatar.png'}}" />
      <text class="comment-author">{{item.authorId.nickname}}</text>
    </view>
    <view class="comment-content">{{item.content}}</view>
  </view>
  <view class="comment-input-bar">
    <input class="comment-input" placeholder="写评论..." value="{{inputText}}" bindinput="onInput" confirm-type="send" bindconfirm="submit" />
    <view class="comment-send" bindtap="submit">发送</view>
  </view>
</view>
```

```css
/* miniprogram/components/comment/comment.wxss */
.comment-item { padding: 16rpx 0; border-bottom: 1rpx solid #f0f0f0; }
.comment-header { display: flex; align-items: center; gap: 8rpx; margin-bottom: 8rpx; }
.avatar-tiny { width: 32rpx; height: 32rpx; border-radius: 50%; }
.comment-author { font-size: 24rpx; color: #666; }
.comment-content { font-size: 26rpx; color: #333; padding-left: 40rpx; }
.comment-input-bar { display: flex; align-items: center; padding: 16rpx 0; }
.comment-input { flex: 1; height: 64rpx; padding: 0 20rpx; background: #f5f5f5; border-radius: 32rpx; font-size: 26rpx; }
.comment-send { margin-left: 16rpx; color: #1890ff; font-size: 28rpx; }
```

```json
{
  "component": true
}
```

**Step 3: Commit**

```bash
git add miniprogram/components/
git commit -m "feat: add problem-card and comment reusable components"
```

---

### Task 22: 最终集成 — 完善 app.js 路由注册与测试

**Files:**
- Modify: `server/src/app.js` (确认所有路由已注册)

**Step 1: 确认 server/src/app.js 最终版本**

```javascript
// server/src/app.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { createServer } = require('http');
const { Server } = require('socket.io');
require('dotenv').config();

const { apiLimiter } = require('./middlewares/rateLimiter');
const errorHandler = require('./middlewares/errorHandler');
const setupChat = require('./services/chatSocket');

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: '*' } });

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));

// 路由
app.use('/api', apiLimiter);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/problems', require('./routes/problem'));
app.use('/api/submissions', require('./routes/submission'));
app.use('/api/posts', require('./routes/post'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/import', require('./routes/import'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/latex', require('./routes/latex'));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use(errorHandler);

// WebSocket
setupChat(io);

// 数据库连接
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = { app, io };
```

**Step 2: 手动冒烟测试**

启动服务器并验证：

```bash
# 终端 1：启动 MongoDB（需已安装）
mongod

# 终端 2：启动 Redis（需已安装）
redis-server

# 终端 3：启动后端
cd /root/teach/server
cp .env.example .env  # 填入实际配置
npm run dev
```

验证健康检查：
```bash
curl http://localhost:3000/health
# 期望: {"status":"ok"}
```

**Step 3: Commit**

```bash
git add server/src/app.js
git commit -m "feat: finalize app.js with all routes and socket setup"
```

---

### Task 23: 创建 .env 和部署说明

**Files:**
- Create: `server/.env.example` (已存在，确认完整)
- Modify: `server/package.json` (确认 scripts)

**Step 1: 确认 .env.example 完整**

```
PORT=3000
MONGODB_URI=mongodb://localhost:27017/math-competition
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-jwt-secret-here
ANTHROPIC_API_KEY=your-anthropic-api-key
WECHAT_APPID=your-wechat-appid
WECHAT_SECRET=your-wechat-secret
```

**Step 2: 确认 package.json scripts**

```json
{
  "scripts": {
    "dev": "nodemon src/app.js",
    "start": "node src/app.js",
    "test": "jest --runInBand"
  }
}
```

**Step 3: 最终 Commit**

```bash
git add -A
git commit -m "chore: finalize project setup and configuration"
```

---

## 总结

| Phase | Tasks | 内容 |
|-------|-------|------|
| 1 | 1-3 | 项目初始化、数据模型、中间件 |
| 2 | 4-7 | 用户登录、题库 CRUD、提交、论坛 API |
| 3 | 8-11 | AI 服务、WebSocket 对话、批量导入、路由注册 |
| 4 | 12-19 | 小程序所有页面（首页、题目、论坛、AI 对话、个人中心、错题本） |
| 5 | 20-23 | LaTeX 组件、公共组件、集成测试、部署配置 |
