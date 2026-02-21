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
