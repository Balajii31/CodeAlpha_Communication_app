import io from 'socket.io-client';

class ChatService {
  constructor() {
    this.socket = null;
    this.isConnected = false;
    this.roomId = null;
    this.messages = [];
    
    // Event callbacks
    this.onMessage = null;
    this.onTyping = null;
    this.onStopTyping = null;
    this.onError = null;
    this.onConnected = null;
    this.onDisconnected = null;
  }

  // Initialize chat service
  initialize(token) {
    try {
      // Connect to socket server
      this.socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
        auth: { token },
        transports: ['websocket', 'polling']
      });

      this.setupSocketListeners();
      return true;
    } catch (error) {
      console.error('Failed to initialize chat service:', error);
      if (this.onError) this.onError(error);
      return false;
    }
  }

  // Setup socket event listeners
  setupSocketListeners() {
    this.socket.on('connect', () => {
      console.log('Connected to chat server');
      this.isConnected = true;
      if (this.onConnected) this.onConnected();
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from chat server');
      this.isConnected = false;
      if (this.onDisconnected) this.onDisconnected();
    });

    this.socket.on('chat-message', (data) => {
      console.log('Received message:', data);
      this.messages.push(data);
      if (this.onMessage) this.onMessage(data);
    });

    this.socket.on('user-typing', (data) => {
      if (this.onTyping) this.onTyping(data);
    });

    this.socket.on('user-stop-typing', (data) => {
      if (this.onStopTyping) this.onStopTyping(data);
    });

    this.socket.on('error', (error) => {
      console.error('Chat error:', error);
      if (this.onError) this.onError(error);
    });
  }

  // Join a chat room
  joinRoom(roomId) {
    if (!this.isConnected) {
      console.error('Chat service not connected');
      return false;
    }

    this.roomId = roomId;
    this.socket.emit('join-room', { roomId });
    return true;
  }

  // Leave current room
  leaveRoom() {
    if (this.roomId && this.isConnected) {
      this.socket.emit('leave-room', { roomId: this.roomId });
      this.roomId = null;
      this.messages = [];
    }
  }

  // Send a message
  sendMessage(message) {
    if (!this.isConnected || !this.roomId) {
      console.error('Not connected to chat room');
      return false;
    }

    if (!message.trim()) {
      return false;
    }

    this.socket.emit('chat-message', {
      roomId: this.roomId,
      message: message.trim()
    });

    return true;
  }

  // Send typing indicator
  startTyping() {
    if (this.isConnected && this.roomId) {
      this.socket.emit('user-typing', { roomId: this.roomId });
    }
  }

  // Stop typing indicator
  stopTyping() {
    if (this.isConnected && this.roomId) {
      this.socket.emit('user-stop-typing', { roomId: this.roomId });
    }
  }

  // Get message history
  getMessages() {
    return this.messages;
  }

  // Clear messages
  clearMessages() {
    this.messages = [];
  }

  // Disconnect
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    
    this.isConnected = false;
    this.roomId = null;
    this.messages = [];
  }
}

export default new ChatService();
