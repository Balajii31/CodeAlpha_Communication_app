const express = require('express');
const Joi = require('joi');
const { v4: uuidv4 } = require('uuid');
const Room = require('../models/Room');
const { authenticateToken, requireRoomPermission, validateRequest } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const createRoomSchema = Joi.object({
  name: Joi.string().max(100).required(),
  description: Joi.string().max(500).optional(),
  isPrivate: Joi.boolean().default(false),
  password: Joi.string().when('isPrivate', {
    is: true,
    then: Joi.string().min(4).required(),
    otherwise: Joi.optional()
  }),
  maxParticipants: Joi.number().min(2).max(50).default(10),
  settings: Joi.object({
    allowScreenShare: Joi.boolean().default(true),
    allowFileShare: Joi.boolean().default(true),
    allowWhiteboard: Joi.boolean().default(true),
    allowChat: Joi.boolean().default(true),
    recordMeeting: Joi.boolean().default(false)
  }).optional()
});

// @route   POST /api/rooms
// @desc    Create a new room
// @access  Private
router.post('/', authenticateToken, validateRequest(createRoomSchema), async (req, res) => {
  try {
    const { name, description, isPrivate, password, maxParticipants, settings } = req.body;
    
    const roomId = uuidv4();
    
    const room = new Room({
      name,
      description,
      roomId,
      host: req.user._id,
      isPrivate,
      password,
      maxParticipants,
      settings: settings || {}
    });

    // Add host as first participant
    room.participants.push({
      user: req.user._id,
      role: 'host',
      joinedAt: new Date()
    });

    await room.save();
    await room.populate('host', 'username firstName lastName avatar');
    await room.populate('participants.user', 'username firstName lastName avatar');

    res.status(201).json({
      message: 'Room created successfully',
      room
    });
  } catch (error) {
    console.error('Create room error:', error);
    res.status(500).json({
      message: 'Failed to create room',
      error: 'CREATE_ROOM_ERROR'
    });
  }
});

// @route   GET /api/rooms
// @desc    Get user's rooms
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    const rooms = await Room.findUserRooms(req.user._id);
    
    res.json({
      rooms
    });
  } catch (error) {
    console.error('Get rooms error:', error);
    res.status(500).json({
      message: 'Failed to get rooms',
      error: 'GET_ROOMS_ERROR'
    });
  }
});

// @route   GET /api/rooms/active
// @desc    Get active public rooms
// @access  Private
router.get('/active', authenticateToken, async (req, res) => {
  try {
    const rooms = await Room.find({
      isActive: true,
      isPrivate: false
    })
    .populate('host', 'username firstName lastName avatar')
    .populate('participants.user', 'username firstName lastName avatar')
    .sort({ createdAt: -1 })
    .limit(20);

    res.json({
      rooms
    });
  } catch (error) {
    console.error('Get active rooms error:', error);
    res.status(500).json({
      message: 'Failed to get active rooms',
      error: 'GET_ACTIVE_ROOMS_ERROR'
    });
  }
});

// @route   GET /api/rooms/:roomId
// @desc    Get room details
// @access  Private
router.get('/:roomId', authenticateToken, async (req, res) => {
  try {
    const { roomId } = req.params;
    
    const room = await Room.findOne({ roomId })
      .populate('host', 'username firstName lastName avatar')
      .populate('participants.user', 'username firstName lastName avatar');

    if (!room) {
      return res.status(404).json({
        message: 'Room not found',
        error: 'ROOM_NOT_FOUND'
      });
    }

    // Check if user has access to room details
    const isParticipant = room.isParticipant(req.user._id);
    const isHost = room.host._id.toString() === req.user._id.toString();

    if (room.isPrivate && !isParticipant && !isHost) {
      return res.status(403).json({
        message: 'Access denied to private room',
        error: 'ACCESS_DENIED'
      });
    }

    res.json({
      room
    });
  } catch (error) {
    console.error('Get room error:', error);
    res.status(500).json({
      message: 'Failed to get room',
      error: 'GET_ROOM_ERROR'
    });
  }
});

// @route   POST /api/rooms/:roomId/join
// @desc    Join a room
// @access  Private
router.post('/:roomId/join', authenticateToken, async (req, res) => {
  try {
    const { roomId } = req.params;
    const { password } = req.body;
    
    const room = await Room.findOne({ roomId });

    if (!room) {
      return res.status(404).json({
        message: 'Room not found',
        error: 'ROOM_NOT_FOUND'
      });
    }

    if (!room.isActive) {
      return res.status(400).json({
        message: 'Room is not active',
        error: 'ROOM_INACTIVE'
      });
    }

    // Check if already a participant
    if (room.isParticipant(req.user._id)) {
      return res.status(400).json({
        message: 'Already a participant',
        error: 'ALREADY_PARTICIPANT'
      });
    }

    // Check room capacity
    if (room.participants.length >= room.maxParticipants) {
      return res.status(400).json({
        message: 'Room is full',
        error: 'ROOM_FULL'
      });
    }

    // Check password for private rooms
    if (room.isPrivate && room.password !== password) {
      return res.status(401).json({
        message: 'Invalid room password',
        error: 'INVALID_PASSWORD'
      });
    }

    // Add user to room
    await room.addParticipant(req.user._id);
    await room.populate('host', 'username firstName lastName avatar');
    await room.populate('participants.user', 'username firstName lastName avatar');

    res.json({
      message: 'Joined room successfully',
      room
    });
  } catch (error) {
    console.error('Join room error:', error);
    res.status(500).json({
      message: 'Failed to join room',
      error: 'JOIN_ROOM_ERROR'
    });
  }
});

// @route   POST /api/rooms/:roomId/leave
// @desc    Leave a room
// @access  Private
router.post('/:roomId/leave', authenticateToken, requireRoomPermission('participant'), async (req, res) => {
  try {
    const room = req.room;
    
    // Host cannot leave their own room, they must end it
    if (room.host._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message: 'Host cannot leave room. Use end room instead.',
        error: 'HOST_CANNOT_LEAVE'
      });
    }

    await room.removeParticipant(req.user._id);

    res.json({
      message: 'Left room successfully'
    });
  } catch (error) {
    console.error('Leave room error:', error);
    res.status(500).json({
      message: 'Failed to leave room',
      error: 'LEAVE_ROOM_ERROR'
    });
  }
});

// @route   POST /api/rooms/:roomId/end
// @desc    End a room (host only)
// @access  Private
router.post('/:roomId/end', authenticateToken, requireRoomPermission('host'), async (req, res) => {
  try {
    const room = req.room;
    
    room.isActive = false;
    room.endedAt = new Date();
    await room.save();

    res.json({
      message: 'Room ended successfully'
    });
  } catch (error) {
    console.error('End room error:', error);
    res.status(500).json({
      message: 'Failed to end room',
      error: 'END_ROOM_ERROR'
    });
  }
});

module.exports = router;
