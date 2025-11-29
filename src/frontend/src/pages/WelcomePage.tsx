import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const WelcomePage: React.FC = () => {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate('/signup');
  };

  const handleSignIn = () => {
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-600 via-pink-500 to-red-400">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center text-white mb-16">
          <h1 className="text-5xl font-bold mb-4">🎨 AI Hairstyle Studio</h1>
          <p className="text-xl text-pink-100 max-w-2xl mx-auto">
            Transform your look with AI-powered hairstyle visualization
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center max-w-md mx-auto mt-8">
            <button 
              onClick={handleGetStarted}
              className="w-full sm:w-auto bg-white text-purple-600 font-semibold py-3 px-8 rounded-full hover:bg-pink-50 transition-all duration-300 cursor-pointer"
            >
              Get Started
            </button>
            <button 
              onClick={handleSignIn}
              className="w-full sm:w-auto bg-transparent border-2 border-white text-white font-semibold py-3 px-8 rounded-full hover:bg-white hover:text-purple-600 transition-all duration-300 cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-8 text-center text-white">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
            <h3 className="text-xl font-semibold mb-2">📸 AI Visualization</h3>
            <p className="text-pink-100">See how different hairstyles look on you</p>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
            <h3 className="text-xl font-semibold mb-2">✂️ Vast Catalog</h3>
            <p className="text-pink-100">Choose from hundreds of curated styles</p>
          </div>
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
            <h3 className="text-xl font-semibold mb-2">📅 Easy Booking</h3>
            <p className="text-pink-100">Book appointments instantly</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WelcomePage;