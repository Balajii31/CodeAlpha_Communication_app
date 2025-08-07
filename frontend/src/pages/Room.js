import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  VideoCameraIcon,
  MicrophoneIcon,
  PhoneXMarkIcon,
  ShareIcon,
  DocumentIcon,
  PaintBrushIcon,
  ChatBubbleLeftIcon,
  PaperAirplaneIcon,
  ArrowUpTrayIcon
} from '@heroicons/react/24/outline';
import { useRoomStore } from '../store/roomStore';
import { useAuthStore } from '../store/authStore';
import webrtcService from '../services/webrtcService';
import chatService from '../services/chatService';
import fileService from '../services/fileService';
import whiteboardService from '../services/whiteboardService';
import toast from 'react-hot-toast';

const Room = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { currentRoom, getRoomDetails, leaveRoom } = useRoomStore();

  // Video/Audio states
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  // UI states
  const [showChat, setShowChat] = useState(true);
  const [showWhiteboard, setShowWhiteboard] = useState(false);
  const [showFiles, setShowFiles] = useState(false);

  // Chat states
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // File states
  const [files, setFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  // Video streams
  const [localStream, setLocalStream] = useState(null);
  const [remoteStreams, setRemoteStreams] = useState(new Map());
  const [participants, setParticipants] = useState([]);

  // Refs
  const localVideoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);
  const chatMessagesRef = useRef(null);

  useEffect(() => {
    const initializeRoom = async () => {
      // Get room details
      const result = await getRoomDetails(roomId);
      if (!result.success) {
        navigate('/dashboard');
        return;
      }

      // Get auth token
      const token = localStorage.getItem('auth-storage') ?
        JSON.parse(localStorage.getItem('auth-storage')).state.token : null;

      if (!token) {
        navigate('/login');
        return;
      }

      try {
        // Initialize services
        await initializeServices(token);

        // Get user media
        const stream = await webrtcService.getUserMedia();
        setLocalStream(stream);

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }

        // Join room
        await webrtcService.joinRoom(roomId);
        chatService.joinRoom(roomId);
        whiteboardService.joinRoom(roomId);

        // Load files
        loadFiles();

      } catch (error) {
        console.error('Failed to initialize room:', error);
        toast.error('Failed to join room');
      }
    };

    initializeRoom();

    // Cleanup on unmount
    return () => {
      cleanup();
    };
  }, [roomId, getRoomDetails, navigate]);

  // Initialize services
  const initializeServices = async (token) => {
    // Initialize WebRTC
    await webrtcService.initialize(token, user._id);
    webrtcService.onRemoteStream = (userId, stream) => {
      setRemoteStreams(prev => new Map(prev.set(userId, stream)));
    };
    webrtcService.onRemoteStreamRemoved = (userId) => {
      setRemoteStreams(prev => {
        const newMap = new Map(prev);
        newMap.delete(userId);
        return newMap;
      });
    };
    webrtcService.onUserJoined = (data) => {
      setParticipants(prev => [...prev, data.user]);
      toast.success(`${data.user.firstName} joined the room`);
    };
    webrtcService.onUserLeft = (data) => {
      setParticipants(prev => prev.filter(p => p._id !== data.userId));
      toast(`${data.user?.firstName || 'Someone'} left the room`);
    };

    // Initialize Chat
    chatService.initialize(token);
    chatService.onMessage = (message) => {
      setMessages(prev => [...prev, message]);
      scrollToBottom();
    };

    // Initialize Whiteboard
    if (canvasRef.current) {
      whiteboardService.initialize(canvasRef.current, token);
    }
  };

  // Load files
  const loadFiles = async () => {
    const result = await fileService.getFiles(roomId);
    if (result.success) {
      setFiles(result.files);
    }
  };

  // Scroll chat to bottom
  const scrollToBottom = () => {
    setTimeout(() => {
      if (chatMessagesRef.current) {
        chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
      }
    }, 100);
  };

  // Handle leave room
  const handleLeaveRoom = async () => {
    cleanup();
    await leaveRoom(roomId);
    navigate('/dashboard');
  };

  // Cleanup function
  const cleanup = () => {
    webrtcService.leaveRoom();
    chatService.leaveRoom();
    whiteboardService.leaveRoom();

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
  };

  // Media control functions
  const toggleAudio = () => {
    const newState = !isAudioEnabled;
    setIsAudioEnabled(newState);
    webrtcService.toggleAudio(newState);
  };

  const toggleVideo = () => {
    const newState = !isVideoEnabled;
    setIsVideoEnabled(newState);
    webrtcService.toggleVideo(newState);
  };

  const toggleScreenShare = async () => {
    try {
      if (!isScreenSharing) {
        await webrtcService.getDisplayMedia();
        setIsScreenSharing(true);
        toast.success('Screen sharing started');
      } else {
        await webrtcService.stopScreenShare();
        setIsScreenSharing(false);
        toast.success('Screen sharing stopped');
      }
    } catch (error) {
      toast.error('Failed to toggle screen share');
    }
  };

  // Chat functions
  const sendMessage = () => {
    if (newMessage.trim()) {
      chatService.sendMessage(newMessage);
      setNewMessage('');
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // File functions
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    const result = await fileService.uploadFile(roomId, file, setUploadProgress);

    if (result.success) {
      toast.success('File uploaded successfully');
      loadFiles();
    } else {
      toast.error(result.error);
    }

    setIsUploading(false);
    setUploadProgress(0);
    e.target.value = '';
  };

  if (!currentRoom) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary-50 via-secondary-50/30 to-accent-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-primary-200 border-t-primary-600 mx-auto mb-4"></div>
          <p className="text-neutral-600">Loading your creative space...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-secondary-50/30 to-accent-50 flex flex-col">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md px-6 py-4 flex items-center justify-between border-b border-neutral-200/50 shadow-sm">
        <div>
          <h1 className="text-neutral-800 text-xl font-bold flex items-center">
            🌸 {currentRoom.name}
          </h1>
          <p className="text-neutral-600 text-sm">Room ID: {currentRoom.roomId}</p>
        </div>
        <div className="flex items-center space-x-4">
          <span className="text-neutral-600 text-sm bg-primary-100 px-3 py-1.5 rounded-full border border-primary-200">
            ✨ {participants.length + 1} participants
          </span>
          <button
            onClick={handleLeaveRoom}
            className="bg-gradient-to-r from-secondary-400 to-secondary-500 hover:from-secondary-500 hover:to-secondary-600 text-white px-4 py-2 rounded-full transition-all duration-300 text-sm font-medium shadow-lg hover:shadow-xl transform hover:scale-105"
          >
            👋 Leave Room
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Video Area */}
        <div className="flex-1 p-6">
          {showWhiteboard ? (
            /* Whiteboard */
            <div className="h-full bg-white rounded-3xl shadow-lg border border-neutral-200/50 p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-neutral-800">🎨 Collaborative Whiteboard</h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => whiteboardService.setTool('pen')}
                    className="btn-soft px-3 py-1.5 text-xs"
                  >
                    ✏️ Pen
                  </button>
                  <button
                    onClick={() => whiteboardService.setTool('eraser')}
                    className="btn-soft px-3 py-1.5 text-xs"
                  >
                    🧹 Eraser
                  </button>
                  <button
                    onClick={() => whiteboardService.clearCanvas()}
                    className="btn-soft px-3 py-1.5 text-xs"
                  >
                    🗑️ Clear
                  </button>
                </div>
              </div>
              <canvas
                ref={canvasRef}
                width={800}
                height={600}
                className="w-full h-full border-2 border-neutral-200 rounded-2xl"
              />
            </div>
          ) : (
            /* Video Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 h-full">
              {/* Local Video */}
              <div className="bg-gradient-to-br from-primary-100 to-primary-200 rounded-3xl relative overflow-hidden shadow-lg border border-primary-200">
                <video
                  ref={localVideoRef}
                  className="w-full h-full object-cover"
                  autoPlay
                  muted
                  playsInline
                />
                <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm text-neutral-800 px-3 py-1.5 rounded-full text-sm font-medium">
                  🌸 You ({user?.firstName})
                </div>
                <div className="absolute top-4 right-4 flex space-x-2">
                  {!isVideoEnabled && (
                    <div className="bg-red-500 text-white p-2 rounded-full">
                      <VideoCameraIcon className="h-4 w-4" />
                    </div>
                  )}
                  {!isAudioEnabled && (
                    <div className="bg-red-500 text-white p-2 rounded-full">
                      <MicrophoneIcon className="h-4 w-4" />
                    </div>
                  )}
                </div>
              </div>

              {/* Remote Videos */}
              {Array.from(remoteStreams.entries()).map(([userId, stream]) => (
                <div key={userId} className="bg-gradient-to-br from-accent-100 to-accent-200 rounded-3xl relative overflow-hidden shadow-lg border border-accent-200">
                  <video
                    className="w-full h-full object-cover"
                    autoPlay
                    playsInline
                    ref={(video) => {
                      if (video) video.srcObject = stream;
                    }}
                  />
                  <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm text-neutral-800 px-3 py-1.5 rounded-full text-sm font-medium">
                    ✨ Participant
                  </div>
                </div>
              ))}

              {/* Placeholder for waiting */}
              {remoteStreams.size === 0 && (
                <div className="bg-gradient-to-br from-secondary-100 to-secondary-200 rounded-3xl flex items-center justify-center shadow-lg border border-secondary-200">
                  <div className="text-center">
                    <div className="text-4xl mb-3">🌟</div>
                    <p className="text-neutral-600 font-medium">Waiting for friends to join...</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="w-80 bg-white/80 backdrop-blur-md border-l border-neutral-200/50">
          {/* Sidebar Tabs */}
          <div className="flex border-b border-neutral-200/50">
            <button
              onClick={() => { setShowChat(true); setShowFiles(false); }}
              className={`flex-1 py-3 px-4 text-sm font-medium transition-all duration-300 ${
                showChat ? 'text-primary-600 bg-primary-50 border-b-2 border-primary-500' : 'text-neutral-600 hover:text-primary-600 hover:bg-primary-50/50'
              }`}
            >
              💬 Chat
            </button>
            <button
              onClick={() => { setShowFiles(true); setShowChat(false); }}
              className={`flex-1 py-3 px-4 text-sm font-medium transition-all duration-300 ${
                showFiles ? 'text-accent-600 bg-accent-50 border-b-2 border-accent-500' : 'text-neutral-600 hover:text-accent-600 hover:bg-accent-50/50'
              }`}
            >
              📁 Files
            </button>
          </div>

          {/* Sidebar Content */}
          <div className="h-full p-4">
            {showChat && (
              <div className="h-full flex flex-col">
                <h3 className="text-neutral-800 font-semibold mb-4 flex items-center">
                  💬 Chat Room
                </h3>

                {/* Messages */}
                <div
                  ref={chatMessagesRef}
                  className="flex-1 bg-gradient-to-br from-primary-50/50 to-accent-50/50 rounded-2xl p-4 mb-4 overflow-y-auto space-y-3"
                >
                  {messages.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="text-4xl mb-2">💭</div>
                      <p className="text-neutral-500 text-sm">
                        Start a conversation! Share your thoughts and ideas.
                      </p>
                    </div>
                  ) : (
                    messages.map((message, index) => (
                      <div key={index} className="bg-white/80 backdrop-blur-sm rounded-2xl p-3 shadow-sm">
                        <div className="flex items-center mb-1">
                          <span className="font-medium text-neutral-800 text-sm">
                            {message.user.firstName} {message.user.lastName}
                          </span>
                          <span className="text-neutral-500 text-xs ml-2">
                            {new Date(message.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-neutral-700 text-sm">{message.message}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Message Input */}
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Share your thoughts..."
                    className="flex-1 bg-white/80 backdrop-blur-sm text-neutral-800 px-4 py-3 rounded-2xl focus:outline-none focus:ring-4 focus:ring-primary-200 border border-neutral-200/50 text-sm"
                  />
                  <button
                    onClick={sendMessage}
                    className="bg-gradient-to-r from-primary-400 to-primary-500 hover:from-primary-500 hover:to-primary-600 text-white p-3 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    <PaperAirplaneIcon className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {showFiles && (
              <div className="h-full flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-neutral-800 font-semibold flex items-center">
                    📁 Shared Files
                  </h3>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="btn-accent px-3 py-1.5 text-xs"
                    disabled={isUploading}
                  >
                    <ArrowUpTrayIcon className="h-4 w-4 mr-1" />
                    Upload
                  </button>
                </div>

                {/* Upload Progress */}
                {isUploading && (
                  <div className="mb-4 bg-white/80 backdrop-blur-sm rounded-2xl p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-neutral-700">Uploading...</span>
                      <span className="text-sm text-neutral-600">{uploadProgress}%</span>
                    </div>
                    <div className="w-full bg-neutral-200 rounded-full h-2">
                      <div
                        className="bg-gradient-to-r from-primary-400 to-accent-400 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      ></div>
                    </div>
                  </div>
                )}

                {/* Files List */}
                <div className="flex-1 bg-gradient-to-br from-accent-50/50 to-secondary-50/50 rounded-2xl p-4 overflow-y-auto">
                  {files.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="text-4xl mb-2">📎</div>
                      <p className="text-neutral-500 text-sm mb-3">
                        No files shared yet. Upload something to get started!
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {files.map((file) => (
                        <div key={file.id} className="bg-white/80 backdrop-blur-sm rounded-2xl p-3 shadow-sm">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <span className="text-2xl mr-3">
                                {fileService.getFileIcon(file.mimeType)}
                              </span>
                              <div>
                                <p className="font-medium text-neutral-800 text-sm">{file.name}</p>
                                <p className="text-neutral-500 text-xs">
                                  {fileService.formatFileSize(file.size)} • {file.uploadedBy?.firstName}
                                </p>
                              </div>
                            </div>
                            <button
                              onClick={() => fileService.downloadFile(roomId, file.id, file.name)}
                              className="text-primary-600 hover:text-primary-700 p-2 rounded-full hover:bg-primary-50 transition-colors"
                            >
                              <ArrowUpTrayIcon className="h-4 w-4 rotate-180" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileUpload}
                  className="hidden"
                  accept=".jpg,.jpeg,.png,.gif,.pdf,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white/90 backdrop-blur-md px-6 py-4 flex items-center justify-center space-x-4 border-t border-neutral-200/50 shadow-lg">
        <button
          onClick={toggleAudio}
          className={`p-4 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 ${
            isAudioEnabled
              ? 'bg-gradient-to-r from-primary-400 to-primary-500 text-white'
              : 'bg-gradient-to-r from-red-400 to-red-500 text-white'
          }`}
        >
          <MicrophoneIcon className="h-5 w-5" />
        </button>

        <button
          onClick={toggleVideo}
          className={`p-4 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 ${
            isVideoEnabled
              ? 'bg-gradient-to-r from-primary-400 to-primary-500 text-white'
              : 'bg-gradient-to-r from-red-400 to-red-500 text-white'
          }`}
        >
          <VideoCameraIcon className="h-5 w-5" />
        </button>

        <button
          onClick={toggleScreenShare}
          className={`p-4 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 ${
            isScreenSharing
              ? 'bg-gradient-to-r from-accent-400 to-accent-500 text-white'
              : 'bg-gradient-to-r from-secondary-200 to-secondary-300 text-neutral-700 hover:from-secondary-300 hover:to-secondary-400'
          }`}
        >
          <ShareIcon className="h-5 w-5" />
        </button>

        <button
          onClick={() => setShowWhiteboard(!showWhiteboard)}
          className={`p-4 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 ${
            showWhiteboard
              ? 'bg-gradient-to-r from-accent-400 to-accent-500 text-white'
              : 'bg-gradient-to-r from-secondary-200 to-secondary-300 text-neutral-700 hover:from-secondary-300 hover:to-secondary-400'
          }`}
        >
          <PaintBrushIcon className="h-5 w-5" />
        </button>

        <button
          onClick={() => setShowChat(!showChat)}
          className={`p-4 rounded-2xl transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105 ${
            showChat
              ? 'bg-gradient-to-r from-primary-400 to-primary-500 text-white'
              : 'bg-gradient-to-r from-secondary-200 to-secondary-300 text-neutral-700 hover:from-secondary-300 hover:to-secondary-400'
          }`}
        >
          <ChatBubbleLeftIcon className="h-5 w-5" />
        </button>

        <div className="w-px h-8 bg-neutral-300 mx-2"></div>

        <button
          onClick={handleLeaveRoom}
          className="p-4 rounded-2xl bg-gradient-to-r from-red-400 to-red-500 hover:from-red-500 hover:to-red-600 text-white transition-all duration-300 shadow-lg hover:shadow-xl transform hover:scale-105"
        >
          <PhoneXMarkIcon className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};

export default Room;
