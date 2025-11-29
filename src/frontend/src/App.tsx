import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import BackButton from './components/BackButton';
import WelcomePage from './pages/WelcomePage';
import LoginPage from './pages/LoginPage';
import SignUpPage from './pages/SignUpPage';
import UploadPage from './pages/UploadPage';
import HistoryPage from './pages/HistoryPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import HomePage from './pages/HomePage';
import TryHairstylePage from './pages/TryHairstylePage';
import HairColorStudioPage from './pages/HairColorStudioPage';
import BookAppointmentPage from './pages/BookAppointmentPage';
import AdminUsersPage from './pages/AdminUsersPage';
import './App.css';

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <div className="App min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
          <SiteNav />
          <BackBar />
          <Routes>
            <Route path="/" element={<WelcomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignUpPage />} />
            <Route path="/home" element={
              <ProtectedRoute>
                <HomePage />
              </ProtectedRoute>
            } />
            <Route path="/upload" element={
              <ProtectedRoute>
                <UploadPage />
              </ProtectedRoute>
            } />
            {/* First two pages wired: Try New Hairstyle and Hair Color Studio */}
            <Route path="/try" element={
              <ProtectedRoute>
                <TryHairstylePage />
              </ProtectedRoute>
            } />
            <Route path="/color" element={
              <ProtectedRoute>
                <HairColorStudioPage />
              </ProtectedRoute>
            } />
            <Route path="/history" element={
              <ProtectedRoute>
                <HistoryPage />
              </ProtectedRoute>
            } />
            <Route path="/book" element={
              <ProtectedRoute>
                <BookAppointmentPage />
              </ProtectedRoute>
            } />
            <Route path="/admin/users" element={
              <ProtectedRoute>
                <AdminUsersPage />
              </ProtectedRoute>
            } />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            } />
            
            <Route path="/profile" element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            } />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
};

// Global back bar displayed on all pages except the welcome page
const BackBar: React.FC = () => {
  const location = useLocation();
  // Hide on the root welcome page only
  if (location.pathname === '/') return null;
  return (
    <div className="bg-transparent">
      <div className="container mx-auto px-4 pt-4">
        <BackButton label="Back" />
      </div>
    </div>
  );
};

export default App;

// Simple site navbar; hidden on auth pages

const SiteNav: React.FC = () => {
  const location = useLocation();
  // Hooks must be called unconditionally at the top of the component
  const { user } = useAuth();
  const hideOn = ['/', '/login', '/signup'];
  if (hideOn.includes(location.pathname)) return null;

  return (
    <div className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/home" className="text-lg font-semibold text-gray-800">AI Hairstyle</Link>
      </div>
    </div>
  );
};
