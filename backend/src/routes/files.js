const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const Room = require('../models/Room');
const { authenticateToken, requireRoomPermission } = require('../middleware/auth');

const router = express.Router();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const roomDir = path.join(uploadsDir, req.params.roomId);
    if (!fs.existsSync(roomDir)) {
      fs.mkdirSync(roomDir, { recursive: true });
    }
    cb(null, roomDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/gif',
    'image/webp',
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('File type not allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB default
  }
});

// @route   POST /api/files/:roomId/upload
// @desc    Upload file to room
// @access  Private
router.post('/:roomId/upload', 
  authenticateToken, 
  requireRoomPermission('participant'),
  upload.single('file'),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          message: 'No file uploaded',
          error: 'NO_FILE'
        });
      }

      const room = req.room;

      // Check if file sharing is allowed
      if (!room.settings.allowFileShare) {
        // Delete uploaded file
        fs.unlinkSync(req.file.path);
        return res.status(403).json({
          message: 'File sharing is disabled for this room',
          error: 'FILE_SHARING_DISABLED'
        });
      }

      // Add file to room
      const fileData = {
        name: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimeType: req.file.mimetype,
        uploadedBy: req.user._id,
        uploadedAt: new Date(),
        path: req.file.path
      };

      room.files.push(fileData);
      await room.save();

      // Add to chat history
      const chatMessage = {
        user: req.user._id,
        message: `Shared file: ${req.file.originalname}`,
        timestamp: new Date(),
        type: 'file'
      };
      room.chatHistory.push(chatMessage);
      await room.save();

      res.json({
        message: 'File uploaded successfully',
        file: {
          id: room.files[room.files.length - 1]._id,
          name: fileData.originalName,
          size: fileData.size,
          mimeType: fileData.mimeType,
          uploadedBy: req.user.getPublicProfile(),
          uploadedAt: fileData.uploadedAt
        }
      });
    } catch (error) {
      // Clean up uploaded file on error
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }

      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          message: 'File too large',
          error: 'FILE_TOO_LARGE'
        });
      }

      console.error('File upload error:', error);
      res.status(500).json({
        message: 'File upload failed',
        error: 'UPLOAD_ERROR'
      });
    }
  }
);

// @route   GET /api/files/:roomId
// @desc    Get files in room
// @access  Private
router.get('/:roomId', authenticateToken, requireRoomPermission('participant'), async (req, res) => {
  try {
    const room = req.room;

    const files = room.files.map(file => ({
      id: file._id,
      name: file.originalName,
      size: file.size,
      mimeType: file.mimeType,
      uploadedBy: file.uploadedBy,
      uploadedAt: file.uploadedAt
    }));

    res.json({
      files
    });
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({
      message: 'Failed to get files',
      error: 'GET_FILES_ERROR'
    });
  }
});

// @route   GET /api/files/:roomId/:fileId/download
// @desc    Download file from room
// @access  Private
router.get('/:roomId/:fileId/download', 
  authenticateToken, 
  requireRoomPermission('participant'), 
  async (req, res) => {
    try {
      const { fileId } = req.params;
      const room = req.room;

      const file = room.files.id(fileId);
      if (!file) {
        return res.status(404).json({
          message: 'File not found',
          error: 'FILE_NOT_FOUND'
        });
      }

      // Check if file exists on disk
      if (!fs.existsSync(file.path)) {
        return res.status(404).json({
          message: 'File not found on server',
          error: 'FILE_NOT_FOUND_ON_DISK'
        });
      }

      // Set appropriate headers
      res.setHeader('Content-Disposition', `attachment; filename="${file.originalName}"`);
      res.setHeader('Content-Type', file.mimeType);

      // Stream file to response
      const fileStream = fs.createReadStream(file.path);
      fileStream.pipe(res);
    } catch (error) {
      console.error('File download error:', error);
      res.status(500).json({
        message: 'File download failed',
        error: 'DOWNLOAD_ERROR'
      });
    }
  }
);

// @route   DELETE /api/files/:roomId/:fileId
// @desc    Delete file from room
// @access  Private
router.delete('/:roomId/:fileId', 
  authenticateToken, 
  requireRoomPermission('moderator'), 
  async (req, res) => {
    try {
      const { fileId } = req.params;
      const room = req.room;

      const file = room.files.id(fileId);
      if (!file) {
        return res.status(404).json({
          message: 'File not found',
          error: 'FILE_NOT_FOUND'
        });
      }

      // Check if user can delete (file owner or moderator/host)
      const canDelete = file.uploadedBy.toString() === req.user._id.toString() || 
                       ['moderator', 'host'].includes(req.userRole);

      if (!canDelete) {
        return res.status(403).json({
          message: 'Not authorized to delete this file',
          error: 'DELETE_NOT_AUTHORIZED'
        });
      }

      // Delete file from disk
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }

      // Remove from room
      room.files.pull(fileId);
      await room.save();

      res.json({
        message: 'File deleted successfully'
      });
    } catch (error) {
      console.error('File delete error:', error);
      res.status(500).json({
        message: 'File deletion failed',
        error: 'DELETE_ERROR'
      });
    }
  }
);

module.exports = router;
