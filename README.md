# 数竞刷题 — 数学竞赛刷题微信小程序

面向初中和高中数学竞赛学生的在线刷题平台，集成竞赛题库、智能判题、AI 辅导和社区论坛。

## 功能

### 题库与刷题
- 覆盖代数、几何、数论、组合四大竞赛方向
- 支持选择题自动判分、填空题精确匹配、证明题提交审阅
- 按分类、级别（初中/高中）、难度（1-5星）多维筛选
- 错题本按知识点自动归类，做题记录完整追踪

### AI 智能体
- **题目解析** — 一键获取 AI 生成的分步解题思路，结果自动缓存
- **实时对话** — 针对具体题目与 AI 对话追问，引导思考而非直接给答案
- **薄弱点分析** — 基于做题记录自动识别薄弱知识点，推荐针对性练习
- **题目生成** — 管理员指定知识点和难度，AI 生成原创竞赛题

### 社区论坛
- 每道题下设讨论区，支持发布题解和交流
- 独立论坛板块，自由发帖讨论竞赛心得
- 评论、点赞互动

### 题目导入
- 后台手动录入，支持 LaTeX 公式编辑 + 图片上传
- Excel/JSON 文件批量导入
- AI 自动生成题目（进入待审核状态）

### 公式渲染
- 题目以 LaTeX 格式存储
- 小程序端组件渲染简单公式，服务端 SVG 渲染复杂公式兜底

## 技术栈

| 层 | 技术 |
|----|------|
| 后端 | Node.js, Express, Mongoose, Socket.io |
| 数据库 | MongoDB, Redis |
| AI | Claude API (Anthropic SDK) |
| 前端 | 微信小程序（原生） |
| 鉴权 | 微信登录 + JWT |

## 项目结构

```
teach/
├── server/                     # 后端服务
│   ├── src/
│   │   ├── app.js              # 入口，路由注册
│   │   ├── models/             # Mongoose 模型 (Problem, User, Submission, Post, ChatSession)
│   │   ├── controllers/        # 业务逻辑
│   │   ├── routes/             # API 路由
│   │   ├── services/           # AI 服务、微信登录、批量导入、WebSocket 对话
│   │   └── middlewares/        # JWT 鉴权、限流、错误处理
│   ├── test-server.js          # 内存模拟测试服务器（无需 MongoDB/Redis）
│   └── .env.example
│
├── miniprogram/                # 微信小程序前端
│   ├── pages/
│   │   ├── index/              # 刷题首页（题目列表 + 筛选）
│   │   ├── problem/            # 题目详情（答题 + AI 解析）
│   │   ├── forum/              # 论坛列表
│   │   ├── post/               # 帖子详情 + 发帖
│   │   ├── chat/               # AI 对话
│   │   ├── profile/            # 个人中心（统计 + 薄弱点）
│   │   └── wrongbook/          # 错题本
│   ├── components/             # 公共组件 (LaTeX 渲染、题目卡片、评论)
│   ├── services/api.js         # 统一 API 请求封装
│   └── app.json                # 小程序配置
│
└── docs/plans/                 # 设计文档与实现计划
```

## 快速开始

### 1. 启动后端

```bash
# 安装依赖
cd server
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 填入 MongoDB URI、Redis URL、JWT Secret、Anthropic API Key、微信 AppID/Secret

# 启动（需要 MongoDB 和 Redis 已运行）
npm run dev
```

### 2. 无数据库快速测试

```bash
# 内存模拟服务器，不依赖 MongoDB/Redis，自带种子数据
node server/test-server.js

# 测试
curl http://localhost:3000/health
curl -X POST http://localhost:3000/api/auth/login -H 'Content-Type: application/json' -d '{"code":"student"}'
```

### 3. 启动小程序前端

1. 下载 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 导入 `miniprogram/` 目录
3. 在 `miniprogram/app.js` 中将 `baseUrl` 改为后端实际地址
4. 在 `project.config.json` 中填入小程序 AppID

## API 概览

| 方法 | 路径 | 说明 | 权限 |
|------|------|------|------|
| POST | /api/auth/login | 微信登录 | 公开 |
| GET | /api/auth/profile | 获取个人资料 | 登录 |
| PUT | /api/auth/profile | 更新资料 | 登录 |
| GET | /api/problems | 题目列表（支持筛选分页） | 登录 |
| GET | /api/problems/:id | 题目详情 | 登录 |
| POST | /api/problems | 创建题目 | 管理员 |
| PUT | /api/problems/:id | 编辑/审核题目 | 管理员 |
| DELETE | /api/problems/:id | 删除题目 | 管理员 |
| POST | /api/submissions | 提交答案 | 登录 |
| GET | /api/submissions/history | 做题记录 | 登录 |
| GET | /api/submissions/wrongbook | 错题本 | 登录 |
| GET | /api/ai/analyze/:id | AI 题目解析 | 登录 |
| POST | /api/ai/generate | AI 生成题目 | 管理员 |
| GET | /api/ai/weak-points | 薄弱点分析 | 登录 |
| GET | /api/posts | 论坛帖子列表 | 登录 |
| POST | /api/posts | 发帖 | 登录 |
| POST | /api/posts/:id/comment | 评论 | 登录 |
| POST | /api/posts/:id/like | 点赞/取消 | 登录 |
| POST | /api/import | 批量导入题目 | 管理员 |
| GET | /api/latex/render | LaTeX 转 SVG | 公开 |

## 安全

- JWT 鉴权，所有业务接口需登录
- 角色权限控制（student / teacher / admin）
- API 限流：普通接口 100 次/分钟，AI 接口 10 次/分钟
- AI 对话每用户每天 50 轮上限
- AI 解析结果缓存，避免重复调用
- XSS 过滤，Helmet 安全头
