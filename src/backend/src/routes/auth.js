const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  register,
  login,
  getProfile,
  updateProfile
} = require('../controllers/authController');
const auth = require('../middleware/auth');

const router = express.Router();

// General rate limiter for auth endpoints (registration, etc.)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Allow up to 20 registration requests/IP per 15 mins
  message: {
    success: false,
    message: 'Too many registration attempts. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// Stricter rate limiter for login attempts
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 login attempts per 15 mins
  message: {
    success: false,
    message: 'Too many login attempts. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});

// ------------------- PUBLIC ROUTES -------------------
// Public routes
// Disable rate limiting on register during local development to avoid false positives
router.post('/register', /* authLimiter, */ register); // signup
router.post('/login', loginLimiter, login); // login

// ------------------- PROTECTED ROUTES -------------------
router.get('/profile', auth, getProfile); // get current user profile
router.put('/profile', auth, updateProfile); // update profile

// Token verification route (useful for frontend auto-login)
router.get('/verify', auth, (req, res) => {
  // Return minimal user details so frontend can restore session
  const u = req.user;
  res.json({
    success: true,
    message: 'Token is valid',
    user: u ? {
      id: u.id,
      name: `${u.firstName} ${u.lastName}`.trim(),
      email: u.email,
      role: u.role,
      gender: u.gender,
      phone: u.phone,
      createdAt: u.createdAt
    } : null
  });
});

module.exports = router;
