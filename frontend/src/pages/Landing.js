import React from 'react';
import { Link } from 'react-router-dom';
import { 
  VideoCameraIcon, 
  ShareIcon, 
  DocumentIcon, 
  PaintBrushIcon,
  ShieldCheckIcon,
  UsersIcon 
} from '@heroicons/react/24/outline';

const Landing = () => {
  const features = [
    {
      icon: VideoCameraIcon,
      title: 'Multi-User Video Calling',
      description: 'High-quality peer-to-peer video and audio calls with up to 50 participants'
    },
    {
      icon: ShareIcon,
      title: 'Screen Sharing',
      description: 'Share your screen seamlessly during calls for presentations and collaboration'
    },
    {
      icon: DocumentIcon,
      title: 'File Sharing',
      description: 'Share documents, images, and files instantly within your meeting room'
    },
    {
      icon: PaintBrushIcon,
      title: 'Collaborative Whiteboard',
      description: 'Draw, sketch, and brainstorm together on a real-time collaborative whiteboard'
    },
    {
      icon: ShieldCheckIcon,
      title: 'Secure Communication',
      description: 'End-to-end encryption ensures your conversations and data remain private'
    },
    {
      icon: UsersIcon,
      title: 'Team Collaboration',
      description: 'Built for teams with role-based permissions and meeting management'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-secondary-50/30 to-accent-50">
      {/* Navigation */}
      <nav className="bg-white/90 backdrop-blur-md shadow-sm border-b border-primary-200/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-14">
            <div className="flex items-center">
              <h1 className="text-xl font-bold bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
                💫 BlueWave Connect
              </h1>
            </div>
            <div className="flex space-x-2">
              <Link
                to="/login"
                className="text-primary-700 hover:text-primary-800 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:bg-primary-100"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="btn-primary"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-12">
        <div className="text-center">
          <div className="mb-4">
            <span className="text-4xl mb-3 block">💫🌊</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-neutral-800 mb-4 leading-tight">
            Connect, Collaborate,
            <span className="bg-gradient-to-r from-primary-600 via-secondary-500 to-accent-600 bg-clip-text text-transparent"> Create</span>
          </h1>
          <p className="text-lg text-neutral-600 mb-6 max-w-2xl mx-auto leading-relaxed">
            Experience seamless video calls, real-time collaboration, and intuitive tools
            designed for modern teams who value efficiency and style.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/register"
              className="btn-primary"
            >
              🚀 Get Started
            </Link>
            <Link
              to="/login"
              className="btn-soft"
            >
              💫 Join Room
            </Link>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-neutral-800 mb-3">
            ⚡ Powerful Features for Modern Teams
          </h2>
          <p className="text-base text-neutral-600 max-w-xl mx-auto">
            Everything you need for seamless collaboration and productivity
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => {
            const colors = [
              'from-primary-200 to-primary-300',
              'from-secondary-200 to-secondary-300',
              'from-accent-200 to-accent-300',
              'from-primary-200 to-secondary-200',
              'from-secondary-200 to-accent-200',
              'from-accent-200 to-primary-200'
            ];
            return (
              <div key={index} className="card-blue group">
                <div className="flex items-center mb-3">
                  <div className={`bg-gradient-to-br ${colors[index % colors.length]} p-2.5 rounded-xl group-hover:scale-110 transition-transform duration-200`}>
                    <feature.icon className="h-5 w-5 text-primary-700" />
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-800 ml-3">
                    {feature.title}
                  </h3>
                </div>
                <p className="text-neutral-600 text-sm leading-relaxed">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-gradient-to-r from-primary-400 via-secondary-300 to-accent-400 py-16 relative overflow-hidden">
        <div className="absolute inset-0 bg-white/20"></div>
        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="mb-4">
            <span className="text-4xl">🌟</span>
          </div>
          <h2 className="text-3xl font-bold text-white mb-4">
            Ready to create something beautiful together?
          </h2>
          <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
            Join a community of learners, creators, and dreamers using Pastel Connect
            to bring their ideas to life.
          </p>
          <Link
            to="/register"
            className="bg-white/90 backdrop-blur-sm text-neutral-800 hover:bg-white font-semibold py-4 px-8 rounded-full transition-all duration-300 inline-block shadow-xl hover:shadow-2xl transform hover:scale-105"
          >
            🚀 Start Your Creative Journey
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gradient-to-r from-neutral-50 to-primary-50/30 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-neutral-600">
            Made with 💖 by the Pastel Connect team • Built with React, Node.js, and WebRTC
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
