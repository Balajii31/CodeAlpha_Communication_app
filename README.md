# Real-Time Communication App

A full-stack real-time communication application that combines video conferencing and collaboration tools.

## 🌟 Features

- **Multi-User Video Calling**: WebRTC-based peer-to-peer video/audio connections
- **Screen Sharing**: Share your screen during calls using WebRTC's getDisplayMedia()
- **File Sharing**: Real-time file transfer within sessions
- **Collaborative Whiteboard**: HTML Canvas-based whiteboard with real-time sync
- **User Authentication**: Secure JWT-based authentication with optional Google OAuth
- **End-to-End Security**: Encrypted video/data streams and secure API calls

## 🧰 Tech Stack

### Frontend
- **React.js** - Dynamic UI framework
- **Tailwind CSS** - Responsive design
- **WebRTC** - Video/audio calls and screen sharing
- **Socket.io Client** - Real-time communication

### Backend
- **Node.js + Express** - REST APIs and signaling server
- **Socket.io** - Real-time communication and signaling
- **MongoDB** - User and session data storage
- **JWT** - Authentication and authorization

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

### Installation

1. Clone the repository
```bash
git clone <repository-url>
cd communication-app
```

2. Run the setup script (recommended)
```bash
npm run setup
```
This will guide you through MongoDB configuration and create environment files.

**OR** manually set up:

3. Install all dependencies
```bash
npm run install:all
```

4. Set up MongoDB (choose one option):
   - **MongoDB Atlas (Recommended)**: Create a free cluster at [MongoDB Atlas](https://www.mongodb.com/atlas)
   - **Local MongoDB**: Install MongoDB locally
   - **Docker**: Run `docker run -d --name mongodb -p 27017:27017 mongo:latest`

5. Configure environment variables:
   - Copy `backend/.env.example` to `backend/.env`
   - Copy `frontend/.env.example` to `frontend/.env`
   - Update `MONGODB_URI` in `backend/.env` with your connection string

6. Start the development servers
```bash
npm run dev
```

This will start both the backend server (port 5000) and frontend development server (port 3000).

## 📁 Project Structure

```
communication-app/
├── backend/                 # Node.js/Express backend
│   ├── src/
│   │   ├── controllers/     # Route controllers
│   │   ├── middleware/      # Custom middleware
│   │   ├── models/          # MongoDB models
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   └── utils/           # Utility functions
│   ├── config/              # Configuration files
│   └── tests/               # Backend tests
├── frontend/                # React frontend
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── hooks/           # Custom hooks
│   │   ├── services/        # API services
│   │   ├── utils/           # Utility functions
│   │   └── styles/          # CSS/Tailwind styles
│   └── public/              # Static assets
└── docs/                    # Documentation
```

## 🔧 Development

### Backend Development
```bash
npm run server:dev
```

### Frontend Development
```bash
npm run client:dev
```

### Running Tests
```bash
npm test
```

## 📝 API Documentation

API documentation will be available at `http://localhost:5000/api-docs` when the server is running.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new features
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.
