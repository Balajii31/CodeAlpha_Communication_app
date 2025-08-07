const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ 
        message: 'Access token required',
        error: 'MISSING_TOKEN'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Find user by ID
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({ 
        message: 'Invalid token - user not found',
        error: 'INVALID_TOKEN'
      });
    }

    // Add user to request object
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ 
        message: 'Invalid token',
        error: 'INVALID_TOKEN'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        message: 'Token expired',
        error: 'TOKEN_EXPIRED'
      });
    }

    console.error('Auth middleware error:', error);
    res.status(500).json({ 
      message: 'Authentication error',
      error: 'AUTH_ERROR'
    });
  }
};

// Middleware to check if user is room host or moderator
const requireRoomPermission = (permission = 'participant') => {
  return async (req, res, next) => {
    try {
      const Room = require('../models/Room');
      const { roomId } = req.params;
      const userId = req.user._id;

      const room = await Room.findOne({ roomId });
      
      if (!room) {
        return res.status(404).json({ 
          message: 'Room not found',
          error: 'ROOM_NOT_FOUND'
        });
      }

      // Check if user is host
      if (room.host.toString() === userId.toString()) {
        req.room = room;
        req.userRole = 'host';
        return next();
      }

      // Check if user is participant
      const participant = room.participants.find(
        p => p.user.toString() === userId.toString()
      );

      if (!participant) {
        return res.status(403).json({ 
          message: 'Access denied - not a room participant',
          error: 'NOT_PARTICIPANT'
        });
      }

      // Check permission level
      const roleHierarchy = {
        'participant': 1,
        'moderator': 2,
        'host': 3
      };

      const requiredLevel = roleHierarchy[permission];
      const userLevel = roleHierarchy[participant.role];

      if (userLevel < requiredLevel) {
        return res.status(403).json({ 
          message: `Access denied - ${permission} permission required`,
          error: 'INSUFFICIENT_PERMISSION'
        });
      }

      req.room = room;
      req.userRole = participant.role;
      next();
    } catch (error) {
      console.error('Room permission middleware error:', error);
      res.status(500).json({ 
        message: 'Permission check error',
        error: 'PERMISSION_ERROR'
      });
    }
  };
};

// Middleware to validate request body
const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    
    if (error) {
      return res.status(400).json({
        message: 'Validation error',
        error: 'VALIDATION_ERROR',
        details: error.details.map(detail => ({
          field: detail.path.join('.'),
          message: detail.message
        }))
      });
    }
    
    next();
  };
};

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );
};

// Verify token without middleware (for socket authentication)
const verifyToken = (token) => {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return null;
  }
};

module.exports = {
  authenticateToken,
  requireRoomPermission,
  validateRequest,
  generateToken,
  verifyToken
};
