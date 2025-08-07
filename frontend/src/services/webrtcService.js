import io from 'socket.io-client';

class WebRTCService {
  constructor() {
    this.socket = null;
    this.localStream = null;
    this.remoteStreams = new Map();
    this.peerConnections = new Map();
    this.isInitialized = false;
    this.roomId = null;
    this.userId = null;
    
    // WebRTC configuration
    this.rtcConfig = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
      ]
    };

    // Event callbacks
    this.onRemoteStream = null;
    this.onRemoteStreamRemoved = null;
    this.onUserJoined = null;
    this.onUserLeft = null;
    this.onError = null;
  }

  // Initialize WebRTC service
  async initialize(token, userId) {
    try {
      this.userId = userId;
      
      // Connect to socket server
      this.socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
        auth: { token },
        transports: ['websocket', 'polling']
      });

      this.setupSocketListeners();
      this.isInitialized = true;
      
      return true;
    } catch (error) {
      console.error('Failed to initialize WebRTC service:', error);
      if (this.onError) this.onError(error);
      return false;
    }
  }

  // Setup socket event listeners
  setupSocketListeners() {
    this.socket.on('connect', () => {
      console.log('Connected to signaling server');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from signaling server');
    });

    this.socket.on('user-joined', (data) => {
      console.log('User joined:', data.user);
      if (this.onUserJoined) this.onUserJoined(data);
      
      // If we have a local stream, initiate call to new user
      if (this.localStream && data.user._id !== this.userId) {
        this.initiateCall(data.user._id);
      }
    });

    this.socket.on('user-left', (data) => {
      console.log('User left:', data.userId);
      this.handleUserLeft(data.userId);
      if (this.onUserLeft) this.onUserLeft(data);
    });

    this.socket.on('webrtc-offer', async (data) => {
      await this.handleOffer(data.fromUserId, data.offer);
    });

    this.socket.on('webrtc-answer', async (data) => {
      await this.handleAnswer(data.fromUserId, data.answer);
    });

    this.socket.on('webrtc-ice-candidate', async (data) => {
      await this.handleIceCandidate(data.fromUserId, data.candidate);
    });

    this.socket.on('error', (error) => {
      console.error('Socket error:', error);
      if (this.onError) this.onError(error);
    });
  }

  // Join a room
  async joinRoom(roomId) {
    if (!this.isInitialized) {
      throw new Error('WebRTC service not initialized');
    }

    this.roomId = roomId;
    this.socket.emit('join-room', { roomId });
  }

  // Leave current room
  leaveRoom() {
    if (this.roomId) {
      this.socket.emit('leave-room', { roomId: this.roomId });
      this.cleanup();
    }
  }

  // Get user media (camera and microphone)
  async getUserMedia(constraints = { video: true, audio: true }) {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      return this.localStream;
    } catch (error) {
      console.error('Failed to get user media:', error);
      if (this.onError) this.onError(error);
      throw error;
    }
  }

  // Get display media (screen sharing)
  async getDisplayMedia() {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });
      
      // Replace video track in existing peer connections
      const videoTrack = displayStream.getVideoTracks()[0];
      
      for (const [userId, pc] of this.peerConnections) {
        const sender = pc.getSenders().find(s => 
          s.track && s.track.kind === 'video'
        );
        if (sender) {
          await sender.replaceTrack(videoTrack);
        }
      }

      // Handle screen share end
      videoTrack.onended = () => {
        this.stopScreenShare();
      };

      return displayStream;
    } catch (error) {
      console.error('Failed to get display media:', error);
      if (this.onError) this.onError(error);
      throw error;
    }
  }

  // Stop screen sharing
  async stopScreenShare() {
    try {
      // Get camera stream again
      const cameraStream = await navigator.mediaDevices.getUserMedia({ 
        video: true, 
        audio: true 
      });
      
      const videoTrack = cameraStream.getVideoTracks()[0];
      
      // Replace screen share with camera in peer connections
      for (const [userId, pc] of this.peerConnections) {
        const sender = pc.getSenders().find(s => 
          s.track && s.track.kind === 'video'
        );
        if (sender) {
          await sender.replaceTrack(videoTrack);
        }
      }

      // Update local stream
      if (this.localStream) {
        const oldVideoTrack = this.localStream.getVideoTracks()[0];
        if (oldVideoTrack) {
          oldVideoTrack.stop();
          this.localStream.removeTrack(oldVideoTrack);
        }
        this.localStream.addTrack(videoTrack);
      }

    } catch (error) {
      console.error('Failed to stop screen share:', error);
      if (this.onError) this.onError(error);
    }
  }

  // Initiate call to another user
  async initiateCall(targetUserId) {
    try {
      const pc = this.createPeerConnection(targetUserId);
      
      // Add local stream tracks
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => {
          pc.addTrack(track, this.localStream);
        });
      }

      // Create and send offer
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      this.socket.emit('webrtc-offer', {
        roomId: this.roomId,
        targetUserId,
        offer
      });

    } catch (error) {
      console.error('Failed to initiate call:', error);
      if (this.onError) this.onError(error);
    }
  }

  // Handle incoming offer
  async handleOffer(fromUserId, offer) {
    try {
      const pc = this.createPeerConnection(fromUserId);

      // Add local stream tracks
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => {
          pc.addTrack(track, this.localStream);
        });
      }

      await pc.setRemoteDescription(offer);
      
      // Create and send answer
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      this.socket.emit('webrtc-answer', {
        roomId: this.roomId,
        targetUserId: fromUserId,
        answer
      });

    } catch (error) {
      console.error('Failed to handle offer:', error);
      if (this.onError) this.onError(error);
    }
  }

  // Handle incoming answer
  async handleAnswer(fromUserId, answer) {
    try {
      const pc = this.peerConnections.get(fromUserId);
      if (pc) {
        await pc.setRemoteDescription(answer);
      }
    } catch (error) {
      console.error('Failed to handle answer:', error);
      if (this.onError) this.onError(error);
    }
  }

  // Handle ICE candidate
  async handleIceCandidate(fromUserId, candidate) {
    try {
      const pc = this.peerConnections.get(fromUserId);
      if (pc) {
        await pc.addIceCandidate(candidate);
      }
    } catch (error) {
      console.error('Failed to handle ICE candidate:', error);
      if (this.onError) this.onError(error);
    }
  }

  // Create peer connection
  createPeerConnection(userId) {
    const pc = new RTCPeerConnection(this.rtcConfig);
    this.peerConnections.set(userId, pc);

    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.socket.emit('webrtc-ice-candidate', {
          roomId: this.roomId,
          targetUserId: userId,
          candidate: event.candidate
        });
      }
    };

    // Handle remote stream
    pc.ontrack = (event) => {
      console.log('Received remote stream from:', userId);
      const [remoteStream] = event.streams;
      this.remoteStreams.set(userId, remoteStream);
      
      if (this.onRemoteStream) {
        this.onRemoteStream(userId, remoteStream);
      }
    };

    // Handle connection state changes
    pc.onconnectionstatechange = () => {
      console.log(`Connection state with ${userId}:`, pc.connectionState);
      
      if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
        this.handleUserLeft(userId);
      }
    };

    return pc;
  }

  // Handle user leaving
  handleUserLeft(userId) {
    // Close peer connection
    const pc = this.peerConnections.get(userId);
    if (pc) {
      pc.close();
      this.peerConnections.delete(userId);
    }

    // Remove remote stream
    const stream = this.remoteStreams.get(userId);
    if (stream) {
      this.remoteStreams.delete(userId);
      if (this.onRemoteStreamRemoved) {
        this.onRemoteStreamRemoved(userId);
      }
    }
  }

  // Toggle audio
  toggleAudio(enabled) {
    if (this.localStream) {
      const audioTracks = this.localStream.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = enabled;
      });
    }
  }

  // Toggle video
  toggleVideo(enabled) {
    if (this.localStream) {
      const videoTracks = this.localStream.getVideoTracks();
      videoTracks.forEach(track => {
        track.enabled = enabled;
      });
    }
  }

  // Cleanup
  cleanup() {
    // Close all peer connections
    this.peerConnections.forEach(pc => pc.close());
    this.peerConnections.clear();

    // Stop local stream
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => track.stop());
      this.localStream = null;
    }

    // Clear remote streams
    this.remoteStreams.clear();

    this.roomId = null;
  }

  // Disconnect
  disconnect() {
    this.cleanup();
    
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    
    this.isInitialized = false;
  }
}

export default new WebRTCService();
