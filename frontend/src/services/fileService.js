import axios from 'axios';

class FileService {
  constructor() {
    this.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    this.maxFileSize = 10 * 1024 * 1024; // 10MB
    
    this.allowedTypes = [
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
  }

  // Validate file before upload
  validateFile(file) {
    const errors = [];

    // Check file size
    if (file.size > this.maxFileSize) {
      errors.push(`File size must be less than ${this.maxFileSize / (1024 * 1024)}MB`);
    }

    // Check file type
    if (!this.allowedTypes.includes(file.type)) {
      errors.push('File type not supported');
    }

    // Check file name
    if (file.name.length > 255) {
      errors.push('File name too long');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Upload file to room
  async uploadFile(roomId, file, onProgress = null) {
    try {
      // Validate file
      const validation = this.validateFile(file);
      if (!validation.isValid) {
        throw new Error(validation.errors.join(', '));
      }

      // Create form data
      const formData = new FormData();
      formData.append('file', file);

      // Upload with progress tracking
      const response = await axios.post(
        `${this.baseURL}/files/${roomId}/upload`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress: (progressEvent) => {
            if (onProgress) {
              const percentCompleted = Math.round(
                (progressEvent.loaded * 100) / progressEvent.total
              );
              onProgress(percentCompleted);
            }
          }
        }
      );

      return {
        success: true,
        file: response.data.file
      };

    } catch (error) {
      console.error('File upload error:', error);
      
      const message = error.response?.data?.message || error.message || 'Upload failed';
      
      return {
        success: false,
        error: message
      };
    }
  }

  // Get files in room
  async getFiles(roomId) {
    try {
      const response = await axios.get(`${this.baseURL}/files/${roomId}`);
      
      return {
        success: true,
        files: response.data.files
      };

    } catch (error) {
      console.error('Get files error:', error);
      
      const message = error.response?.data?.message || 'Failed to get files';
      
      return {
        success: false,
        error: message
      };
    }
  }

  // Download file
  async downloadFile(roomId, fileId, fileName) {
    try {
      const response = await axios.get(
        `${this.baseURL}/files/${roomId}/${fileId}/download`,
        {
          responseType: 'blob'
        }
      );

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return {
        success: true
      };

    } catch (error) {
      console.error('File download error:', error);
      
      const message = error.response?.data?.message || 'Download failed';
      
      return {
        success: false,
        error: message
      };
    }
  }

  // Delete file
  async deleteFile(roomId, fileId) {
    try {
      await axios.delete(`${this.baseURL}/files/${roomId}/${fileId}`);
      
      return {
        success: true
      };

    } catch (error) {
      console.error('File delete error:', error);
      
      const message = error.response?.data?.message || 'Delete failed';
      
      return {
        success: false,
        error: message
      };
    }
  }

  // Get file icon based on type
  getFileIcon(mimeType) {
    if (mimeType.startsWith('image/')) {
      return '🖼️';
    } else if (mimeType === 'application/pdf') {
      return '📄';
    } else if (mimeType.includes('word')) {
      return '📝';
    } else if (mimeType.includes('excel') || mimeType.includes('sheet')) {
      return '📊';
    } else if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) {
      return '📽️';
    } else if (mimeType === 'text/plain') {
      return '📃';
    } else {
      return '📎';
    }
  }

  // Format file size
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Check if file is image
  isImage(mimeType) {
    return mimeType.startsWith('image/');
  }

  // Get preview URL for images
  getPreviewUrl(roomId, fileId, mimeType) {
    if (this.isImage(mimeType)) {
      return `${this.baseURL}/files/${roomId}/${fileId}/download`;
    }
    return null;
  }
}

export default new FileService();
