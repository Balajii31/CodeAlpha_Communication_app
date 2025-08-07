const express = require('express');
const cors = require('cors');
require('dotenv').config();

console.log('🚀 Starting simple auth server...');

const app = express();

// CORS configuration
const corsOptions = {
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check route
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Simple auth server is running',
    timestamp: new Date().toISOString()
  });
});

// Simple auth routes without database
app.post('/api/auth/register', (req, res) => {
  console.log('Register request received:', req.body);
  res.status(500).json({
    message: 'Database not connected',
    error: 'MONGODB_NOT_CONNECTED'
  });
});

app.post('/api/auth/login', (req, res) => {
  console.log('Login request received:', req.body);
  res.status(500).json({
    message: 'Database not connected',
    error: 'MONGODB_NOT_CONNECTED'
  });
});

app.get('/api/auth/me', (req, res) => {
  res.status(401).json({
    message: 'Database not connected',
    error: 'MONGODB_NOT_CONNECTED'
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Simple auth server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 Frontend can now test auth endpoints (will return DB errors)`);
});

console.log('✅ Server setup complete');
