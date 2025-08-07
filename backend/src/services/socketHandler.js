const { verifyToken } = require('../middleware/auth');
const User = require('../models/User');
const Room = require('../models/Room');

// Store active connections
const activeConnections = new Map();
const roomConnections = new Map();

const socketHandler = (io) => {
  // Authentication middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      const decoded = verifyToken(token);
      if (!decoded) {
        return next(new Error('Authentication error: Invalid token'));
      }

      const user = await User.findById(decoded.userId).select('-password');
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.user.username} (${socket.id})`);
    
    // Store active connection
    activeConnections.set(socket.userId, {
      socketId: socket.id,
      user: socket.user,
      joinedAt: new Date()
    });

    // Update user online status
    updateUserOnlineStatus(socket.userId, true);

    // Handle joining a room
    socket.on('join-room', async (data) => {
      try {
        const { roomId } = data;
        
        const room = await Room.findOne({ roomId })
          .populate('host', 'username firstName lastName avatar')
          .populate('participants.user', 'username firstName lastName avatar');

        if (!room) {
          socket.emit('error', { message: 'Room not found' });
          return;
        }

        // Check if user is allowed to join
        if (!room.isParticipant(socket.userId) && room.host._id.toString() !== socket.userId) {
          socket.emit('error', { message: 'Not authorized to join this room' });
          return;
        }

        // Join socket room
        socket.join(roomId);
        socket.currentRoom = roomId;

        // Add to room connections
        if (!roomConnections.has(roomId)) {
          roomConnections.set(roomId, new Map());
        }
        roomConnections.get(roomId).set(socket.userId, socket.id);

        // Notify others in the room
        socket.to(roomId).emit('user-joined', {
          user: socket.user.getPublicProfile(),
          timestamp: new Date()
        });

        // Send room data to the user
        socket.emit('room-joined', {
          room: room,
          participants: Array.from(roomConnections.get(roomId).keys())
        });

        console.log(`👥 User ${socket.user.username} joined room ${roomId}`);
      } catch (error) {
        console.error('Join room error:', error);
        socket.emit('error', { message: 'Failed to join room' });
      }
    });

    // Handle leaving a room
    socket.on('leave-room', (data) => {
      const { roomId } = data;
      handleLeaveRoom(socket, roomId);
    });

    // Handle WebRTC signaling
    socket.on('webrtc-offer', (data) => {
      const { roomId, targetUserId, offer } = data;
      const targetConnection = getConnectionInRoom(roomId, targetUserId);
      
      if (targetConnection) {
        io.to(targetConnection).emit('webrtc-offer', {
          fromUserId: socket.userId,
          offer
        });
      }
    });

    socket.on('webrtc-answer', (data) => {
      const { roomId, targetUserId, answer } = data;
      const targetConnection = getConnectionInRoom(roomId, targetUserId);
      
      if (targetConnection) {
        io.to(targetConnection).emit('webrtc-answer', {
          fromUserId: socket.userId,
          answer
        });
      }
    });

    socket.on('webrtc-ice-candidate', (data) => {
      const { roomId, targetUserId, candidate } = data;
      const targetConnection = getConnectionInRoom(roomId, targetUserId);
      
      if (targetConnection) {
        io.to(targetConnection).emit('webrtc-ice-candidate', {
          fromUserId: socket.userId,
          candidate
        });
      }
    });

    // Handle chat messages
    socket.on('chat-message', async (data) => {
      try {
        const { roomId, message } = data;
        
        if (!socket.currentRoom || socket.currentRoom !== roomId) {
          socket.emit('error', { message: 'Not in the specified room' });
          return;
        }

        const room = await Room.findOne({ roomId });
        if (!room) {
          socket.emit('error', { message: 'Room not found' });
          return;
        }

        // Add message to room chat history
        const chatMessage = {
          user: socket.userId,
          message: message.trim(),
          timestamp: new Date(),
          type: 'text'
        };

        room.chatHistory.push(chatMessage);
        await room.save();

        // Broadcast message to room
        io.to(roomId).emit('chat-message', {
          ...chatMessage,
          user: socket.user.getPublicProfile()
        });
      } catch (error) {
        console.error('Chat message error:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle whiteboard updates
    socket.on('whiteboard-update', (data) => {
      const { roomId, drawingData } = data;
      
      if (socket.currentRoom === roomId) {
        socket.to(roomId).emit('whiteboard-update', {
          fromUserId: socket.userId,
          drawingData
        });
      }
    });

    // Handle screen sharing
    socket.on('screen-share-start', (data) => {
      const { roomId } = data;
      
      if (socket.currentRoom === roomId) {
        socket.to(roomId).emit('screen-share-start', {
          fromUserId: socket.userId,
          user: socket.user.getPublicProfile()
        });
      }
    });

    socket.on('screen-share-stop', (data) => {
      const { roomId } = data;
      
      if (socket.currentRoom === roomId) {
        socket.to(roomId).emit('screen-share-stop', {
          fromUserId: socket.userId
        });
      }
    });

    // Handle disconnection
    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${socket.user.username} (${socket.id})`);
      
      // Handle leaving current room
      if (socket.currentRoom) {
        handleLeaveRoom(socket, socket.currentRoom);
      }

      // Remove from active connections
      activeConnections.delete(socket.userId);
      
      // Update user offline status
      updateUserOnlineStatus(socket.userId, false);
    });
  });

  // Helper functions
  function handleLeaveRoom(socket, roomId) {
    if (!roomId) return;

    socket.leave(roomId);
    
    // Remove from room connections
    if (roomConnections.has(roomId)) {
      roomConnections.get(roomId).delete(socket.userId);
      
      // Clean up empty room connections
      if (roomConnections.get(roomId).size === 0) {
        roomConnections.delete(roomId);
      }
    }

    // Notify others in the room
    socket.to(roomId).emit('user-left', {
      userId: socket.userId,
      user: socket.user.getPublicProfile(),
      timestamp: new Date()
    });

    socket.currentRoom = null;
    console.log(`👥 User ${socket.user.username} left room ${roomId}`);
  }

  function getConnectionInRoom(roomId, userId) {
    const roomConns = roomConnections.get(roomId);
    return roomConns ? roomConns.get(userId) : null;
  }

  async function updateUserOnlineStatus(userId, isOnline) {
    try {
      await User.findByIdAndUpdate(userId, {
        isOnline,
        lastSeen: new Date()
      });
    } catch (error) {
      console.error('Error updating user online status:', error);
    }
  }
};

module.exports = socketHandler;
