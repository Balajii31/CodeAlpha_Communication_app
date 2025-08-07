const express = require('express');
const http = require('http');
require('dotenv').config();

console.log('🚀 Starting debug server...');

const app = express();
const server = http.createServer(app);

console.log('✅ Express app created');

// Basic middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

console.log('✅ Basic middleware added');

// Health check route
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Debug server is running',
    timestamp: new Date().toISOString()
  });
});

console.log('✅ Health route added');

// Test route
app.get('/', (req, res) => {
  res.json({ message: 'Communication App Backend - Debug Mode' });
});

console.log('✅ Test route added');

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Debug server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
});

console.log('✅ Server listen called');
