import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface BackButtonProps {
  label?: string;
  className?: string;
}

const BackButton: React.FC<BackButtonProps> = ({ label = 'Back', className = '' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const handleBack = () => {
    // If we have history to go back, and referrer is same origin, go back
    const sameOriginRef = document.referrer && document.referrer.startsWith(window.location.origin);
    if (window.history.length > 1 && sameOriginRef) {
      navigate(-1);
      return;
    }
    // Fallback: go to a sensible landing based on auth state
    navigate(user ? '/home' : '/');
  };

  return (
    <button
      onClick={handleBack}
      aria-label={`Go back from ${location.pathname}`}
      className={`text-purple-600 hover:text-purple-800 flex items-center gap-2 ${className}`}
    >
      <span aria-hidden>←</span>
      <span>{label}</span>
    </button>
  );
};

export default BackButton;
