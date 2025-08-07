import { create } from 'zustand';
import axios from 'axios';
import toast from 'react-hot-toast';

const useRoomStore = create((set, get) => ({
  // State
  rooms: [],
  activeRooms: [],
  currentRoom: null,
  participants: [],
  loading: false,
  
  // Actions
  fetchRooms: async () => {
    try {
      set({ loading: true });
      const response = await axios.get('/rooms');
      set({ rooms: response.data.rooms, loading: false });
    } catch (error) {
      console.error('Fetch rooms error:', error);
      toast.error('Failed to fetch rooms');
      set({ loading: false });
    }
  },

  fetchActiveRooms: async () => {
    try {
      const response = await axios.get('/rooms/active');
      set({ activeRooms: response.data.rooms });
    } catch (error) {
      console.error('Fetch active rooms error:', error);
      toast.error('Failed to fetch active rooms');
    }
  },

  createRoom: async (roomData) => {
    try {
      const response = await axios.post('/rooms', roomData);
      const newRoom = response.data.room;
      
      set(state => ({
        rooms: [newRoom, ...state.rooms]
      }));
      
      toast.success('Room created successfully!');
      return { success: true, room: newRoom };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to create room';
      toast.error(message);
      return { success: false, error: message };
    }
  },

  joinRoom: async (roomId, password = null) => {
    try {
      const payload = password ? { password } : {};
      const response = await axios.post(`/rooms/${roomId}/join`, payload);
      const room = response.data.room;
      
      set({ currentRoom: room });
      toast.success('Joined room successfully!');
      return { success: true, room };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to join room';
      toast.error(message);
      return { success: false, error: message };
    }
  },

  leaveRoom: async (roomId) => {
    try {
      await axios.post(`/rooms/${roomId}/leave`);
      set({ currentRoom: null, participants: [] });
      toast.success('Left room successfully');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to leave room';
      toast.error(message);
      return { success: false, error: message };
    }
  },

  endRoom: async (roomId) => {
    try {
      await axios.post(`/rooms/${roomId}/end`);
      set({ currentRoom: null, participants: [] });
      toast.success('Room ended successfully');
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to end room';
      toast.error(message);
      return { success: false, error: message };
    }
  },

  getRoomDetails: async (roomId) => {
    try {
      const response = await axios.get(`/rooms/${roomId}`);
      return { success: true, room: response.data.room };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to get room details';
      return { success: false, error: message };
    }
  },

  setCurrentRoom: (room) => {
    set({ currentRoom: room });
  },

  updateParticipants: (participants) => {
    set({ participants });
  },

  addParticipant: (participant) => {
    set(state => ({
      participants: [...state.participants, participant]
    }));
  },

  removeParticipant: (participantId) => {
    set(state => ({
      participants: state.participants.filter(p => p.id !== participantId)
    }));
  },

  clearCurrentRoom: () => {
    set({ 
      currentRoom: null, 
      participants: [] 
    });
  }
}));

export { useRoomStore };
