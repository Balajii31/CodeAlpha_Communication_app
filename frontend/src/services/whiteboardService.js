import io from 'socket.io-client';

class WhiteboardService {
  constructor() {
    this.socket = null;
    this.canvas = null;
    this.ctx = null;
    this.isDrawing = false;
    this.roomId = null;
    this.tool = 'pen';
    this.color = '#000000';
    this.lineWidth = 2;
    this.lastX = 0;
    this.lastY = 0;
    
    // Drawing history for undo/redo
    this.history = [];
    this.historyStep = -1;
    
    // Event callbacks
    this.onRemoteDrawing = null;
    this.onError = null;
  }

  // Initialize whiteboard service
  initialize(canvas, token) {
    try {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      
      // Setup canvas
      this.setupCanvas();
      
      // Connect to socket server
      this.socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
        auth: { token },
        transports: ['websocket', 'polling']
      });

      this.setupSocketListeners();
      this.setupCanvasListeners();
      
      // Save initial state
      this.saveState();
      
      return true;
    } catch (error) {
      console.error('Failed to initialize whiteboard service:', error);
      if (this.onError) this.onError(error);
      return false;
    }
  }

  // Setup canvas properties
  setupCanvas() {
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.strokeStyle = this.color;
    this.ctx.lineWidth = this.lineWidth;
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }

  // Setup socket event listeners
  setupSocketListeners() {
    this.socket.on('whiteboard-update', (data) => {
      this.handleRemoteDrawing(data);
    });

    this.socket.on('error', (error) => {
      console.error('Whiteboard error:', error);
      if (this.onError) this.onError(error);
    });
  }

  // Setup canvas event listeners
  setupCanvasListeners() {
    // Mouse events
    this.canvas.addEventListener('mousedown', this.startDrawing.bind(this));
    this.canvas.addEventListener('mousemove', this.draw.bind(this));
    this.canvas.addEventListener('mouseup', this.stopDrawing.bind(this));
    this.canvas.addEventListener('mouseout', this.stopDrawing.bind(this));

    // Touch events for mobile
    this.canvas.addEventListener('touchstart', this.handleTouch.bind(this));
    this.canvas.addEventListener('touchmove', this.handleTouch.bind(this));
    this.canvas.addEventListener('touchend', this.stopDrawing.bind(this));
  }

  // Handle touch events
  handleTouch(e) {
    e.preventDefault();
    const touch = e.touches[0];
    const rect = this.canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    if (e.type === 'touchstart') {
      this.startDrawing({ offsetX: x, offsetY: y });
    } else if (e.type === 'touchmove') {
      this.draw({ offsetX: x, offsetY: y });
    }
  }

  // Start drawing
  startDrawing(e) {
    this.isDrawing = true;
    this.lastX = e.offsetX;
    this.lastY = e.offsetY;

    if (this.tool === 'pen') {
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.strokeStyle = this.color;
    } else if (this.tool === 'eraser') {
      this.ctx.globalCompositeOperation = 'destination-out';
    }

    this.ctx.lineWidth = this.lineWidth;
    this.ctx.beginPath();
    this.ctx.moveTo(this.lastX, this.lastY);
  }

  // Draw
  draw(e) {
    if (!this.isDrawing) return;

    const currentX = e.offsetX;
    const currentY = e.offsetY;

    this.ctx.lineTo(currentX, currentY);
    this.ctx.stroke();

    // Emit drawing data to other users
    if (this.socket && this.roomId) {
      this.socket.emit('whiteboard-update', {
        roomId: this.roomId,
        drawingData: {
          type: 'draw',
          tool: this.tool,
          color: this.color,
          lineWidth: this.lineWidth,
          fromX: this.lastX,
          fromY: this.lastY,
          toX: currentX,
          toY: currentY
        }
      });
    }

    this.lastX = currentX;
    this.lastY = currentY;
  }

  // Stop drawing
  stopDrawing() {
    if (this.isDrawing) {
      this.isDrawing = false;
      this.saveState();
    }
  }

  // Handle remote drawing
  handleRemoteDrawing(data) {
    const { drawingData } = data;
    
    if (drawingData.type === 'draw') {
      this.ctx.save();
      
      if (drawingData.tool === 'pen') {
        this.ctx.globalCompositeOperation = 'source-over';
        this.ctx.strokeStyle = drawingData.color;
      } else if (drawingData.tool === 'eraser') {
        this.ctx.globalCompositeOperation = 'destination-out';
      }
      
      this.ctx.lineWidth = drawingData.lineWidth;
      this.ctx.lineCap = 'round';
      this.ctx.lineJoin = 'round';
      
      this.ctx.beginPath();
      this.ctx.moveTo(drawingData.fromX, drawingData.fromY);
      this.ctx.lineTo(drawingData.toX, drawingData.toY);
      this.ctx.stroke();
      
      this.ctx.restore();
    } else if (drawingData.type === 'clear') {
      this.clearCanvas(false);
    }

    if (this.onRemoteDrawing) {
      this.onRemoteDrawing(data);
    }
  }

  // Join whiteboard room
  joinRoom(roomId) {
    this.roomId = roomId;
    if (this.socket) {
      this.socket.emit('join-room', { roomId });
    }
  }

  // Leave whiteboard room
  leaveRoom() {
    if (this.roomId && this.socket) {
      this.socket.emit('leave-room', { roomId: this.roomId });
      this.roomId = null;
    }
  }

  // Set drawing tool
  setTool(tool) {
    this.tool = tool;
  }

  // Set drawing color
  setColor(color) {
    this.color = color;
  }

  // Set line width
  setLineWidth(width) {
    this.lineWidth = width;
  }

  // Clear canvas
  clearCanvas(broadcast = true) {
    this.ctx.fillStyle = '#ffffff';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    
    if (broadcast && this.socket && this.roomId) {
      this.socket.emit('whiteboard-update', {
        roomId: this.roomId,
        drawingData: {
          type: 'clear'
        }
      });
    }
    
    this.saveState();
  }

  // Save canvas state for undo/redo
  saveState() {
    this.historyStep++;
    if (this.historyStep < this.history.length) {
      this.history.length = this.historyStep;
    }
    this.history.push(this.canvas.toDataURL());
  }

  // Undo last action
  undo() {
    if (this.historyStep > 0) {
      this.historyStep--;
      this.restoreState(this.history[this.historyStep]);
    }
  }

  // Redo last undone action
  redo() {
    if (this.historyStep < this.history.length - 1) {
      this.historyStep++;
      this.restoreState(this.history[this.historyStep]);
    }
  }

  // Restore canvas state
  restoreState(dataUrl) {
    const img = new Image();
    img.onload = () => {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.ctx.drawImage(img, 0, 0);
    };
    img.src = dataUrl;
  }

  // Download canvas as image
  downloadCanvas(filename = 'whiteboard.png') {
    const link = document.createElement('a');
    link.download = filename;
    link.href = this.canvas.toDataURL();
    link.click();
  }

  // Resize canvas
  resizeCanvas(width, height) {
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    this.canvas.width = width;
    this.canvas.height = height;
    this.setupCanvas();
    this.ctx.putImageData(imageData, 0, 0);
  }

  // Disconnect
  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    
    this.roomId = null;
    this.history = [];
    this.historyStep = -1;
  }
}

export default new WhiteboardService();
