// index.js - Server bootstrap and HTTP/WebSocket listener

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
require('dotenv').config();

const registerSocketHandlers = require('./socket');

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 4000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || '*';

app.use(cors({
  origin: CLIENT_ORIGIN,
  methods: ['GET', 'POST'],
}));

app.use(express.json());

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// Socket.io initialization with cookie isolation
const io = new Server(server, {
  cors: {
    origin: CLIENT_ORIGIN,
    methods: ['GET', 'POST'],
    credentials: false,
  },
  cookie: false, // Ensure tabs never share session cookies
  transports: ['websocket'],
  pingInterval: 10000,
  pingTimeout: 5000,
});

// Attach socket event listeners
registerSocketHandlers(io);

server.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`  SKRIBBL GAME SERVER RUNNING ON PORT ${PORT} `);
  console.log(`  Health Check: http://localhost:${PORT}/api/health`);
  console.log(`=========================================`);
});
