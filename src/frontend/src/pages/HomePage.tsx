import React from 'react';
import { Link } from 'react-router-dom';

const HomePage: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-10">
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center">
        <h1 className="text-3xl font-bold text-gray-800 mb-3">AI Hairstyle Studio</h1>
        <p className="text-gray-600 mb-8">Try new hairstyles, recolor with highlights or ombre, and match styles from a reference photo — while preserving your exact face and identity.</p>
        <div className="flex flex-wrap justify-center gap-4">
          <Link to="/try" className="px-5 py-3 rounded-lg bg-purple-600 text-white hover:bg-purple-700">Try New Hairstyle</Link>
          <Link to="/color" className="px-5 py-3 rounded-lg bg-pink-600 text-white hover:bg-pink-700">Hair Color Studio</Link>
          <Link to="/book" className="px-5 py-3 rounded-lg bg-green-600 text-white hover:bg-green-700">Book Appointment</Link>
          <Link to="/history" className="px-5 py-3 rounded-lg bg-gray-100 text-gray-800 hover:bg-gray-200">History</Link>
          <Link to="/profile" className="px-5 py-3 rounded-lg bg-gray-100 text-gray-800 hover:bg-gray-200">Profile</Link>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
