import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  PlusIcon, 
  VideoCameraIcon, 
  UsersIcon, 
  ClockIcon,
  ArrowRightIcon
} from '@heroicons/react/24/outline';
import { useAuthStore } from '../store/authStore';
import { useRoomStore } from '../store/roomStore';

const Dashboard = () => {
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const { user } = useAuthStore();
  const { rooms, activeRooms, fetchRooms, fetchActiveRooms, createRoom } = useRoomStore();
  const navigate = useNavigate();

  useEffect(() => {
    fetchRooms();
    fetchActiveRooms();
  }, [fetchRooms, fetchActiveRooms]);

  const handleCreateRoom = async (roomData) => {
    const result = await createRoom(roomData);
    if (result.success) {
      setShowCreateRoom(false);
      navigate(`/room/${result.room.roomId}`);
    }
  };

  const handleJoinRoom = (roomId) => {
    navigate(`/room/${roomId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-secondary-50/30 to-accent-50">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <div className="mb-6 text-center">
          <div className="mb-3">
            <span className="text-3xl">💫</span>
          </div>
          <h1 className="text-2xl font-bold text-neutral-800 mb-2">
            Welcome back, {user?.firstName}! 🌊
          </h1>
          <p className="text-neutral-600 text-base">
            Ready to connect and collaborate?
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <button
            onClick={() => setShowCreateRoom(true)}
            className="card-blue text-left group"
          >
            <div className="flex items-center">
              <div className="bg-gradient-to-br from-primary-400 to-primary-500 p-3 rounded-xl group-hover:scale-110 transition-transform duration-200">
                <PlusIcon className="h-5 w-5 text-white" />
              </div>
              <div className="ml-3">
                <h3 className="text-base font-semibold text-neutral-800">🚀 Create Room</h3>
                <p className="text-neutral-600 text-sm">Start new session</p>
              </div>
            </div>
          </button>

          <Link
            to="/join"
            className="card-blue text-left group"
          >
            <div className="flex items-center">
              <div className="bg-gradient-to-br from-secondary-400 to-secondary-500 p-3 rounded-xl group-hover:scale-110 transition-transform duration-200">
                <VideoCameraIcon className="h-5 w-5 text-white" />
              </div>
              <div className="ml-3">
                <h3 className="text-base font-semibold text-neutral-800">💫 Join Room</h3>
                <p className="text-neutral-600 text-sm">Enter existing room</p>
              </div>
            </div>
          </Link>

          <Link
            to="/schedule"
            className="card-blue text-left group"
          >
            <div className="flex items-center">
              <div className="bg-gradient-to-br from-accent-400 to-accent-500 p-3 rounded-xl group-hover:scale-110 transition-transform duration-200">
                <ClockIcon className="h-5 w-5 text-white" />
              </div>
              <div className="ml-3">
                <h3 className="text-base font-semibold text-neutral-800">⏰ Schedule</h3>
                <p className="text-neutral-600 text-sm">Plan meetings</p>
              </div>
            </div>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Your Rooms */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Your Rooms</h2>
              <Link
                to="/rooms"
                className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center"
              >
                View all
                <ArrowRightIcon className="h-4 w-4 ml-1" />
              </Link>
            </div>

            {rooms.length > 0 ? (
              <div className="space-y-4">
                {rooms.slice(0, 5).map((room) => (
                  <div
                    key={room._id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center">
                      <div className="bg-primary-100 p-2 rounded-lg">
                        <VideoCameraIcon className="h-5 w-5 text-primary-600" />
                      </div>
                      <div className="ml-3">
                        <h3 className="text-sm font-medium text-gray-900">{room.name}</h3>
                        <p className="text-xs text-gray-500">
                          {room.participantCount} participants
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleJoinRoom(room.roomId)}
                      className="btn-primary text-sm px-3 py-1"
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <VideoCameraIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No rooms yet</p>
                <button
                  onClick={() => setShowCreateRoom(true)}
                  className="text-primary-600 hover:text-primary-500 text-sm font-medium mt-2"
                >
                  Create your first room
                </button>
              </div>
            )}
          </div>

          {/* Active Public Rooms */}
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-semibold text-gray-900">Active Public Rooms</h2>
              <button
                onClick={fetchActiveRooms}
                className="text-primary-600 hover:text-primary-500 text-sm font-medium"
              >
                Refresh
              </button>
            </div>

            {activeRooms.length > 0 ? (
              <div className="space-y-4">
                {activeRooms.slice(0, 5).map((room) => (
                  <div
                    key={room._id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center">
                      <div className="bg-green-100 p-2 rounded-lg">
                        <UsersIcon className="h-5 w-5 text-green-600" />
                      </div>
                      <div className="ml-3">
                        <h3 className="text-sm font-medium text-gray-900">{room.name}</h3>
                        <p className="text-xs text-gray-500">
                          by {room.host.firstName} {room.host.lastName}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleJoinRoom(room.roomId)}
                      className="btn-secondary text-sm px-3 py-1"
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <UsersIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No active public rooms</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Room Modal */}
      {showCreateRoom && (
        <CreateRoomModal
          onClose={() => setShowCreateRoom(false)}
          onSubmit={handleCreateRoom}
        />
      )}
    </div>
  );
};

// Create Room Modal Component
const CreateRoomModal = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isPrivate: false,
    password: '',
    maxParticipants: 10
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Create New Room</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Room Name
            </label>
            <input
              type="text"
              required
              className="input-field"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Enter room name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (Optional)
            </label>
            <textarea
              className="input-field"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe your meeting"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Participants
            </label>
            <select
              className="input-field"
              value={formData.maxParticipants}
              onChange={(e) => setFormData({ ...formData, maxParticipants: parseInt(e.target.value) })}
            >
              <option value={5}>5 participants</option>
              <option value={10}>10 participants</option>
              <option value={20}>20 participants</option>
              <option value={50}>50 participants</option>
            </select>
          </div>

          <div className="flex items-center">
            <input
              type="checkbox"
              id="isPrivate"
              className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              checked={formData.isPrivate}
              onChange={(e) => setFormData({ ...formData, isPrivate: e.target.checked })}
            />
            <label htmlFor="isPrivate" className="ml-2 text-sm text-gray-700">
              Private room (requires password)
            </label>
          </div>

          {formData.isPrivate && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Room Password
              </label>
              <input
                type="password"
                required
                className="input-field"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Enter room password"
              />
            </div>
          )}

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-primary flex-1"
            >
              Create Room
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Dashboard;
