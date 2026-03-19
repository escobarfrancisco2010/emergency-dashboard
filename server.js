const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const helmet = require('helmet');

const emergencyService = require('./backend/services/EmergencyService');
const SocketHandler = require('./backend/sockets/SocketHandler');
const ReminderService = require('./backend/services/ReminderService');
const emergencyRoutes = require('./backend/routes/EmergencyRoutes');
const authRoutes = require('./backend/routes/AuthRoutes');
const userRoutes = require('./backend/routes/UserRoutes'); // Added userRoutes import
const analyticsRoutes = require('./backend/routes/AnalyticsRoutes');
const authMiddleware = require('./backend/middleware/authMiddleware');
const logger = require('./backend/services/LoggerService');
const globalErrorHandler = require('./backend/middleware/errorMiddleware');
const AppError = require('./backend/utils/AppError');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Request Logging
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.url}`);
  next();
});

// Middlewares
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
      connectSrc: ["'self'", "ws:", "wss:", "http:", "https:", "https://nominatim.openstreetmap.org"],
    },
  },
}));
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
// Socket.io Setup
const io = new Server(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
    methods: ["GET", "POST"]
  },
  pingTimeout: 60000,
});

io.on('new_namespace', (namespace) => {
  logger.info(`🔌 New namespace created: ${namespace.name}`);
});

// Initialize Handlers and Services
const socketHandler = new SocketHandler(io);
const reminderService = new ReminderService(socketHandler);

// HTTP Routes
app.get('/api/auth', authRoutes); // Fixed: should be app.use
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/emergencies', authMiddleware, emergencyRoutes);

app.use(express.static(path.join(__dirname, 'build')));

// Fallback to React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// 404 Handler for APIs
app.all('/api/*', (req, res, next) => {
  next(new AppError(`No se puede encontrar ${req.originalUrl} en este servidor`, 404));
});

// Centralized Error Middleware
app.use(globalErrorHandler);

// Start Server
async function start() {
  try {
    logger.info('🚀 Finalizing backend initialization...');
    await emergencyService.init();
    reminderService.start();

    server.listen(PORT, '0.0.0.0', () => {
      logger.info(`🚨 Emergency Dashboard Server running on port ${PORT}`);
      logger.info(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

start();
