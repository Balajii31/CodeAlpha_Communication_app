import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';
import toast from 'react-hot-toast';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Configure axios defaults
axios.defaults.baseURL = API_BASE_URL;

const useAuthStore = create(
  persist(
    (set, get) => ({
      // State
      user: null,
      token: null,
      isAuthenticated: false,
      loading: true,

      // Actions
      login: async (credentials) => {
        try {
          const response = await axios.post('/auth/login', credentials);
          const { token, user } = response.data;

          // Set token in axios headers
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

          set({
            user,
            token,
            isAuthenticated: true,
            loading: false
          });

          toast.success('Login successful!');
          return { success: true };
        } catch (error) {
          const message = error.response?.data?.message || 'Login failed';
          toast.error(message);
          return { success: false, error: message };
        }
      },

      register: async (userData) => {
        try {
          const response = await axios.post('/auth/register', userData);
          const { token, user } = response.data;

          // Set token in axios headers
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

          set({
            user,
            token,
            isAuthenticated: true,
            loading: false
          });

          toast.success('Registration successful!');
          return { success: true };
        } catch (error) {
          console.error('Registration error:', error.response?.data || error);

          // Handle validation errors with details
          if (error.response?.data?.error === 'VALIDATION_ERROR' && error.response?.data?.details) {
            const validationErrors = error.response.data.details;
            const errorMessages = validationErrors.map(err => `${err.field}: ${err.message}`).join(', ');
            toast.error(`Validation Error: ${errorMessages}`);
            return { success: false, error: 'VALIDATION_ERROR', details: validationErrors };
          }

          const message = error.response?.data?.message || 'Registration failed';
          toast.error(message);
          return { success: false, error: message };
        }
      },

      logout: async () => {
        try {
          const { token } = get();
          if (token) {
            await axios.post('/auth/logout');
          }
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          // Clear token from axios headers
          delete axios.defaults.headers.common['Authorization'];

          set({
            user: null,
            token: null,
            isAuthenticated: false,
            loading: false
          });

          toast.success('Logged out successfully');
        }
      },

      updateProfile: async (profileData) => {
        try {
          const response = await axios.put('/auth/profile', profileData);
          const { user } = response.data;

          set({ user });
          toast.success('Profile updated successfully!');
          return { success: true };
        } catch (error) {
          const message = error.response?.data?.message || 'Profile update failed';
          toast.error(message);
          return { success: false, error: message };
        }
      },

      checkAuth: async () => {
        try {
          const { token } = get();
          
          if (!token) {
            set({ loading: false });
            return;
          }

          // Set token in axios headers
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;

          const response = await axios.get('/auth/me');
          const { user } = response.data;

          set({
            user,
            isAuthenticated: true,
            loading: false
          });
        } catch (error) {
          console.error('Auth check failed:', error);
          
          // Clear invalid token
          delete axios.defaults.headers.common['Authorization'];
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            loading: false
          });
        }
      },

      // Initialize auth state
      initialize: () => {
        const { checkAuth } = get();
        checkAuth();
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);

// Initialize auth on store creation
useAuthStore.getState().initialize();

export { useAuthStore };
