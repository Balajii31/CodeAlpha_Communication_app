const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

console.log('🚀 Starting Communication App Backend...');

const app = express();
const server = http.createServer(app);

// CORS configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200
};

// Socket.io setup
const io = socketIo(server, {
  cors: corsOptions,
  transports: ['websocket', 'polling']
});

console.log('✅ Express and Socket.io setup complete');

// Security middleware
app.use(helmet());
app.use(cors(corsOptions));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.'
});

app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

console.log('✅ Middleware setup complete');

// Health check route
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Communication App Backend is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

console.log('🛣️ Loading routes...');

// Load routes with error handling
try {
  const authRoutes = require('./src/routes/auth');
  app.use('/api/auth', authRoutes);
  console.log('✅ Auth routes loaded');
} catch (error) {
  console.error('❌ Failed to load auth routes:', error.message);
}

try {
  const userRoutes = require('./src/routes/users');
  app.use('/api/users', userRoutes);
  console.log('✅ User routes loaded');
} catch (error) {
  console.error('❌ Failed to load user routes:', error.message);
}

try {
  const roomRoutes = require('./src/routes/rooms');
  app.use('/api/rooms', roomRoutes);
  console.log('✅ Room routes loaded');
} catch (error) {
  console.error('❌ Failed to load room routes:', error.message);
}

try {
  const fileRoutes = require('./src/routes/files');
  app.use('/api/files', fileRoutes);
  console.log('✅ File routes loaded');
} catch (error) {
  console.error('❌ Failed to load file routes:', error.message);
}

console.log('🔌 Setting up socket handler...');

try {
  const socketHandler = require('./src/services/socketHandler');
  socketHandler(io);
  console.log('✅ Socket handler loaded');
} catch (error) {
  console.error('❌ Failed to load socket handler:', error.message);
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔗 Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:3000'}`);
});

// Connect to MongoDB after server starts (non-blocking)
console.log('🔄 Connecting to MongoDB in background...');
setTimeout(async () => {
  try {
    const connectDB = require('./src/config/database');
    await connectDB();
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    console.log('⚠️ Server will continue without database');
  }
}, 1000);

module.exports = { app, server, io };
