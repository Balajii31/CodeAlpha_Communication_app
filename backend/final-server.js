const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');
require('dotenv').config();

console.log('🚀 Starting Communication App Backend...');

// Connect to MongoDB first
const connectDB = async () => {
  try {
    console.log('🔄 Connecting to MongoDB...');
    
    await mongoose.connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });

    console.log(`✅ MongoDB Connected: ${mongoose.connection.host}`);
    return true;
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    return false;
  }
};

const startServer = async () => {
  // Connect to database first
  const dbConnected = await connectDB();
  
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
    const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    res.json({ 
      status: 'OK', 
      message: 'Communication App Backend is running',
      database: dbStatus,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development'
    });
  });

  console.log('🛣️ Loading routes...');

  // Load routes only after DB is connected
  if (dbConnected) {
    try {
      const authRoutes = require('./src/routes/auth');
      const userRoutes = require('./src/routes/users');
      const roomRoutes = require('./src/routes/rooms');
      const fileRoutes = require('./src/routes/files');

      app.use('/api/auth', authRoutes);
      app.use('/api/users', userRoutes);
      app.use('/api/rooms', roomRoutes);
      app.use('/api/files', fileRoutes);

      console.log('✅ All routes loaded successfully');

      // Socket handler
      const socketHandler = require('./src/services/socketHandler');
      socketHandler(io);
      console.log('✅ Socket handler loaded');

    } catch (error) {
      console.error('❌ Error loading routes:', error.message);
    }
  } else {
    // Fallback routes when DB is not connected
    app.use('/api/*', (req, res) => {
      res.status(503).json({
        message: 'Database not connected',
        error: 'SERVICE_UNAVAILABLE'
      });
    });
    console.log('⚠️ Database not connected, using fallback routes');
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
    console.log(`💾 Database: ${dbConnected ? 'Connected' : 'Disconnected'}`);
  });

  return { app, server, io };
};

// Start the server
startServer().catch(console.error);
