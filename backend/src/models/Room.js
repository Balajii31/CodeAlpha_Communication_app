const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Room name is required'],
    trim: true,
    maxlength: [100, 'Room name cannot exceed 100 characters']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  roomId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    role: {
      type: String,
      enum: ['host', 'moderator', 'participant'],
      default: 'participant'
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  isPrivate: {
    type: Boolean,
    default: false
  },
  password: {
    type: String,
    default: null
  },
  maxParticipants: {
    type: Number,
    default: 10,
    min: 2,
    max: 50
  },
  settings: {
    allowScreenShare: {
      type: Boolean,
      default: true
    },
    allowFileShare: {
      type: Boolean,
      default: true
    },
    allowWhiteboard: {
      type: Boolean,
      default: true
    },
    allowChat: {
      type: Boolean,
      default: true
    },
    recordMeeting: {
      type: Boolean,
      default: false
    }
  },
  whiteboard: {
    data: {
      type: String,
      default: null
    },
    lastModified: {
      type: Date,
      default: Date.now
    }
  },
  files: [{
    name: String,
    originalName: String,
    size: Number,
    mimeType: String,
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    path: String
  }],
  chatHistory: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    message: {
      type: String,
      required: true,
      maxlength: 1000
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    type: {
      type: String,
      enum: ['text', 'file', 'system'],
      default: 'text'
    }
  }],
  endedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

// Indexes for better performance
roomSchema.index({ roomId: 1 });
roomSchema.index({ host: 1 });
roomSchema.index({ 'participants.user': 1 });
roomSchema.index({ isActive: 1 });
roomSchema.index({ createdAt: -1 });

// Virtual for participant count
roomSchema.virtual('participantCount').get(function() {
  return this.participants.length;
});

// Instance method to add participant
roomSchema.methods.addParticipant = function(userId, role = 'participant') {
  const existingParticipant = this.participants.find(
    p => p.user.toString() === userId.toString()
  );
  
  if (!existingParticipant) {
    this.participants.push({
      user: userId,
      role: role,
      joinedAt: new Date()
    });
  }
  
  return this.save();
};

// Instance method to remove participant
roomSchema.methods.removeParticipant = function(userId) {
  this.participants = this.participants.filter(
    p => p.user.toString() !== userId.toString()
  );
  
  return this.save();
};

// Instance method to check if user is participant
roomSchema.methods.isParticipant = function(userId) {
  return this.participants.some(
    p => p.user.toString() === userId.toString()
  );
};

// Instance method to get participant role
roomSchema.methods.getParticipantRole = function(userId) {
  const participant = this.participants.find(
    p => p.user.toString() === userId.toString()
  );
  return participant ? participant.role : null;
};

// Static method to find active rooms
roomSchema.statics.findActiveRooms = function() {
  return this.find({ isActive: true })
    .populate('host', 'username firstName lastName avatar')
    .populate('participants.user', 'username firstName lastName avatar')
    .sort({ createdAt: -1 });
};

// Static method to find user's rooms
roomSchema.statics.findUserRooms = function(userId) {
  return this.find({
    $or: [
      { host: userId },
      { 'participants.user': userId }
    ]
  })
  .populate('host', 'username firstName lastName avatar')
  .populate('participants.user', 'username firstName lastName avatar')
  .sort({ createdAt: -1 });
};

module.exports = mongoose.model('Room', roomSchema);
