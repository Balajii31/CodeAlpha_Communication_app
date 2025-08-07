#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

console.log('🚀 Communication App Setup\n');

async function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      resolve(answer);
    });
  });
}

async function setupMongoDB() {
  console.log('📦 MongoDB Configuration\n');
  
  const choice = await askQuestion(
    'Choose MongoDB option:\n' +
    '1. MongoDB Atlas (Cloud) - Recommended\n' +
    '2. Local MongoDB\n' +
    '3. Docker MongoDB\n' +
    '4. Custom connection string\n' +
    'Enter choice (1-4): '
  );

  let mongoUri = '';

  switch (choice) {
    case '1':
      console.log('\n📋 MongoDB Atlas Setup:');
      console.log('1. Go to https://www.mongodb.com/atlas');
      console.log('2. Create a free account and cluster');
      console.log('3. Create a database user');
      console.log('4. Whitelist your IP address');
      console.log('5. Get your connection string\n');
      
      mongoUri = await askQuestion('Enter your MongoDB Atlas connection string: ');
      break;
      
    case '2':
      mongoUri = 'mongodb://localhost:27017/communication_app';
      console.log('\n✅ Using local MongoDB');
      console.log('Make sure MongoDB is installed and running locally');
      break;
      
    case '3':
      mongoUri = 'mongodb://admin:password123@localhost:27017/communication_app?authSource=admin';
      console.log('\n🐳 Docker MongoDB setup:');
      console.log('Run this command to start MongoDB container:');
      console.log('docker run -d --name mongodb -p 27017:27017 -e MONGO_INITDB_ROOT_USERNAME=admin -e MONGO_INITDB_ROOT_PASSWORD=password123 mongo:latest');
      break;
      
    case '4':
      mongoUri = await askQuestion('Enter your custom MongoDB connection string: ');
      break;
      
    default:
      console.log('Invalid choice, using local MongoDB');
      mongoUri = 'mongodb://localhost:27017/communication_app';
  }

  return mongoUri;
}

async function createEnvFiles() {
  const mongoUri = await setupMongoDB();
  
  console.log('\n🔐 Security Configuration');
  const jwtSecret = await askQuestion('Enter JWT secret (or press Enter for default): ') || 
    'your_super_secret_jwt_key_change_this_in_production_' + Math.random().toString(36);

  // Backend .env
  const backendEnv = `PORT=5000
NODE_ENV=development
MONGODB_URI=${mongoUri}
JWT_SECRET=${jwtSecret}
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:3000
MAX_FILE_SIZE=10485760
UPLOAD_PATH=uploads/
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100`;

  // Frontend .env
  const frontendEnv = `REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_SOCKET_URL=http://localhost:5000`;

  // Write files
  fs.writeFileSync(path.join(__dirname, '../backend/.env'), backendEnv);
  fs.writeFileSync(path.join(__dirname, '../frontend/.env'), frontendEnv);

  console.log('\n✅ Environment files created successfully!');
}

async function main() {
  try {
    await createEnvFiles();
    
    console.log('\n🎉 Setup Complete!');
    console.log('\nNext steps:');
    console.log('1. Install dependencies: npm run install:all');
    console.log('2. Start development servers: npm run dev');
    console.log('3. Open http://localhost:3000 in your browser');
    console.log('\n📚 For detailed MongoDB setup instructions, see docs/MONGODB_SETUP.md');
    
  } catch (error) {
    console.error('❌ Setup failed:', error.message);
  } finally {
    rl.close();
  }
}

main();
