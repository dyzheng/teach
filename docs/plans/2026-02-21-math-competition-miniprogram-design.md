# 数学竞赛刷题微信小程序 — 设计文档

## 概述

面向初中和高中数学竞赛学生的微信小程序，集成竞赛题库、在线刷题、AI 智能解析与辅导、社区论坛功能。

## 整体架构

```
┌─────────────────┐     ┌─────────────────────────────┐
│  微信小程序前端   │────▶│  Node.js (Express) 后端 API  │
│  - 刷题界面      │◀────│  - RESTful API               │
│  - LaTeX 渲染    │     │  - WebSocket (实时问答)       │
│  - 论坛社区      │     │  - 题目管理                   │
│  - 个人中心      │     │  - 用户系统                   │
└─────────────────┘     └──────────┬──────────────────┘
                                   │
                    ┌──────────────┼──────────────┐
                    ▼              ▼              ▼
              ┌──────────┐  ┌──────────┐  ┌──────────┐
              │ MongoDB  │  │ Claude   │  │  Redis   │
              │ 题目/用户 │  │ API      │  │ 缓存/会话 │
              │ 论坛数据  │  │ AI 解析  │  │          │
              └──────────┘  └──────────┘  └──────────┘
```

### 核心模块

- **用户系统** — 微信登录，角色分为学生、老师/管理员
- **题库系统** — 题目 CRUD、分类、搜索、批量导入
- **刷题系统** — 做题、判题、错题本、刷题记录
- **AI 智能体** — 题目解析、个性化辅导、实时对话
- **论坛系统** — 题目讨论区 + 独立帖子论坛
- **后台管理** — 题目录入/审核、用户管理、数据统计

## 数据模型

### Problem (题目)

```javascript
{
  _id: ObjectId,
  title: "求证：若 a+b+c=0...",
  content: "LaTeX 格式的题目正文",
  images: ["url1", "url2"],
  category: "algebra",              // algebra/geometry/number_theory/combinatorics
  level: "junior",                  // junior(初中) / senior(高中)
  difficulty: 3,                    // 1-5
  source: "2024 CMO 第3题",
  tags: ["不等式", "柯西不等式"],
  type: "proof",                    // proof(证明) / fill(填空) / choice(选择)
  answer: "标准答案/证明过程(LaTeX)",
  aiAnalysis: "AI 生成的解析缓存",
  createdBy: ObjectId,
  status: "approved",               // draft/pending/approved
  createdAt: Date
}
```

### User (用户)

```javascript
{
  _id: ObjectId,
  openid: "微信openid",
  nickname: "昵称",
  avatar: "头像url",
  role: "student",                  // student / teacher / admin
  grade: "senior_2",
  stats: {
    totalSolved: 120,
    streak: 7,
    weakPoints: ["数论", "组合"]
  },
  createdAt: Date
}
```

### Submission (做题记录)

```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  problemId: ObjectId,
  answer: "学生提交的答案",
  isCorrect: Boolean,
  timeSpent: 300,                  // 秒
  createdAt: Date
}
```

### Post (论坛帖子)

```javascript
{
  _id: ObjectId,
  type: "discussion",              // discussion(独立帖) / solution(题解)
  problemId: ObjectId,             // 题解时关联题目，独立帖为 null
  authorId: ObjectId,
  title: "标题",
  content: "正文(支持LaTeX)",
  images: [],
  likes: 12,
  comments: [{
    authorId: ObjectId,
    content: "评论内容",
    createdAt: Date
  }],
  createdAt: Date
}
```

### ChatSession (AI 对话)

```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  problemId: ObjectId,
  messages: [{
    role: "user" | "assistant",
    content: "对话内容",
    createdAt: Date
  }],
  createdAt: Date
}
```

## 核心功能流程

### 刷题流程

```
选择分类/难度 → 获取题目列表 → 进入做题页面
→ 提交答案 → 自动判题(选择/填空) 或 标记完成(证明题)
→ 查看标准答案 → 请求 AI 解析 → 可进入 AI 对话追问
→ 记录到做题历史 / 错题本
```

### AI 智能体三个场景

1. **题目解析** — 学生点击"AI 解析"，后端调用 Claude API，传入题目内容，返回分步解题思路。结果缓存到 aiAnalysis 字段，避免重复调用
2. **个性化辅导** — 定期分析学生的 Submission 记录，识别错误率高的知识点，生成薄弱点报告并推荐对应题目
3. **实时问答** — 通过 WebSocket 实现，学生针对某道题和 AI 对话。上下文包含题目内容 + 学生答案 + 历史对话，让 AI 能针对性地引导而非直接给答案

### 论坛流程

```
题目讨论区：做题页面 → 点击"讨论" → 查看/发布该题的题解和讨论
独立论坛：论坛首页 → 浏览帖子列表 → 发帖/评论/点赞
```

### 题目导入方式

- **手动录入**：后台管理界面，支持 LaTeX 编辑器 + 图片上传
- **批量导入**：上传 Excel/JSON 文件，后端解析并入库
- **爬取**：管理员触发，从指定来源抓取题目，进入 pending 状态待审核
- **AI 生成**：指定知识点和难度，Claude 生成题目，进入 pending 状态待审核

## 小程序前端页面结构

```
TabBar (底部导航)
├── 首页 (刷题)
│   ├── 分类筛选 (代数/几何/数论/组合 × 初中/高中)
│   ├── 难度筛选 (1-5星)
│   ├── 题目列表 (标题、难度、来源、完成状态)
│   └── 题目详情页
│       ├── 题目内容 (LaTeX 渲染 + 图片)
│       ├── 答题区 (选择/填空/证明题拍照上传)
│       ├── 答案与解析 (提交后展示)
│       ├── AI 解析按钮
│       ├── AI 对话入口
│       └── 讨论区入口
│
├── 论坛
│   ├── 帖子列表 (最新/最热 排序)
│   ├── 发帖页 (标题、正文、LaTeX支持、图片)
│   └── 帖子详情 (正文 + 评论列表 + 点赞)
│
├── AI 助手
│   ├── 对话列表 (历史会话)
│   └── 对话页 (实时聊天界面)
│
└── 我的
    ├── 刷题统计 (总题数、连续天数、正确率)
    ├── 错题本 (按知识点分类)
    ├── 薄弱点分析 (AI 生成的报告)
    ├── 收藏夹
    └── 设置
```

### LaTeX 渲染方案

LaTeX 存储为主，小程序端用 mini-latex 组件渲染简单公式，复杂公式在服务端转为 SVG 用 image 展示。

## 技术选型

### 后端

- Node.js + Express
- MongoDB + Mongoose
- Redis (缓存、会话、限流)
- Socket.io (AI 实时对话)
- Claude API (AI 能力)
- multer + 云存储 (图片上传)

### 小程序前端

- 原生微信小程序
- mini-latex 组件
- 自定义组件库 (题目卡片、评论组件等)

## 项目目录结构

```
teach/
├── server/
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── services/
│   │   ├── middlewares/
│   │   ├── utils/
│   │   └── app.js
│   ├── package.json
│   └── .env
│
├── miniprogram/
│   ├── pages/
│   │   ├── index/
│   │   ├── problem/
│   │   ├── forum/
│   │   ├── post/
│   │   ├── chat/
│   │   ├── profile/
│   │   └── wrongbook/
│   ├── components/
│   │   ├── latex-render/
│   │   ├── problem-card/
│   │   └── comment/
│   ├── services/
│   ├── utils/
│   ├── app.js
│   ├── app.json
│   └── app.wxss
│
└── docs/plans/
```

## 安全与错误处理

### 安全措施

- 微信登录鉴权，JWT token 验证每个请求
- API 限流：普通接口 100次/分钟，AI 对话 10次/分钟
- 题目导入/爬取需 admin 权限
- 用户输入 XSS 过滤（论坛内容、评论）
- AI 对话 prompt 注入防护

### 错误处理

- 统一错误响应格式 `{ code, message, data }`
- AI 调用失败时返回友好提示，不阻塞做题流程
- 图片上传失败时支持重试
- WebSocket 断线自动重连

### AI 成本控制

- 题目解析结果缓存到 MongoDB，相同题目不重复调用
- AI 对话限制每个用户每天对话轮次（如 50 轮）
- 个性化分析按天批量执行，不实时计算
