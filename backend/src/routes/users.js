const express = require('express');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users/search
// @desc    Search users by username or email
// @access  Private
router.get('/search', authenticateToken, async (req, res) => {
  try {
    const { q, limit = 10 } = req.query;
    
    if (!q || q.trim().length < 2) {
      return res.status(400).json({
        message: 'Search query must be at least 2 characters',
        error: 'INVALID_QUERY'
      });
    }

    const searchRegex = new RegExp(q.trim(), 'i');
    
    const users = await User.find({
      $and: [
        { _id: { $ne: req.user._id } }, // Exclude current user
        {
          $or: [
            { username: searchRegex },
            { firstName: searchRegex },
            { lastName: searchRegex },
            { email: searchRegex }
          ]
        }
      ]
    })
    .select('username firstName lastName avatar isOnline lastSeen')
    .limit(parseInt(limit))
    .sort({ username: 1 });

    res.json({
      users: users.map(user => user.getPublicProfile())
    });
  } catch (error) {
    console.error('User search error:', error);
    res.status(500).json({
      message: 'Search failed',
      error: 'SEARCH_ERROR'
    });
  }
});

// @route   GET /api/users/online
// @desc    Get online users
// @access  Private
router.get('/online', authenticateToken, async (req, res) => {
  try {
    const onlineUsers = await User.find({
      $and: [
        { _id: { $ne: req.user._id } },
        { isOnline: true }
      ]
    })
    .select('username firstName lastName avatar isOnline lastSeen')
    .sort({ lastSeen: -1 });

    res.json({
      users: onlineUsers.map(user => user.getPublicProfile())
    });
  } catch (error) {
    console.error('Get online users error:', error);
    res.status(500).json({
      message: 'Failed to get online users',
      error: 'GET_ONLINE_USERS_ERROR'
    });
  }
});

// @route   GET /api/users/:userId
// @desc    Get user profile by ID
// @access  Private
router.get('/:userId', authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId)
      .select('username firstName lastName avatar isOnline lastSeen createdAt');

    if (!user) {
      return res.status(404).json({
        message: 'User not found',
        error: 'USER_NOT_FOUND'
      });
    }

    res.json({
      user: user.getPublicProfile()
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      message: 'Failed to get user profile',
      error: 'GET_USER_PROFILE_ERROR'
    });
  }
});

module.exports = router;
