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

const { apiLimiter } = require('./middlewares/rateLimiter');
const errorHandler = require('./middlewares/errorHandler');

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

const setupChat = require('./services/chatSocket');
setupChat(io);

mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 3000;
httpServer.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = { app, io };
