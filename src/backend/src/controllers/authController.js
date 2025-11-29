const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const prisma = require('../config/prisma');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET || 'fallback-secret-key',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

// Register new user (Prisma/SQLite)
const register = async (req, res) => {
  try {
    let {
      firstName,
      lastName,
      email,
      password,
      phone,
      age,
      gender,
      preferences
    } = req.body || {};

    // Basic validation
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({
        success: false,
        message: 'firstName, lastName, email and password are required'
      });
    }

    // Normalize inputs
    email = String(email).trim().toLowerCase();
    firstName = String(firstName).trim();
    lastName = String(lastName).trim();
    gender = gender ? String(gender).trim().toLowerCase() : undefined;
    if (typeof age !== 'undefined') {
      const n = Number(age);
      age = Number.isFinite(n) ? n : undefined;
    }

    // Check if user already exists (Prisma)
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already registered'
      });
    }

    // Hash password with guard
    let hashedPassword;
    try {
      const salt = await bcrypt.genSalt(12);
      hashedPassword = await bcrypt.hash(password, salt);
    } catch (hashErr) {
      console.error('Password hashing failed:', hashErr);
      return res.status(500).json({
        success: false,
        message: 'Registration failed: password hashing error'
      });
    }

    // Create user (Prisma)
    const user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email,
        password: hashedPassword,
        phone: phone || null,
        age: typeof age === 'number' ? age : null,
        gender: gender || null
      }
    });

    // Generate token
    const token = generateToken(user.id);

    // Return user data without password
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      user: {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role,
        gender: user.gender,
        phone: user.phone
      },
      token
    });

  } catch (error) {
    console.error('Registration error:', error);
    // Provide more actionable error details in development
    const dev = process.env.NODE_ENV !== 'production';
    return res.status(500).json({
      success: false,
      message: dev && error?.message ? `Registration failed: ${error.message}` : 'Registration failed. Please try again.'
    });
  }
};

// Login user (Prisma/SQLite)
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    const emailLc = String(email).toLowerCase();
    // Find by email via Prisma
    const user = await prisma.user.findUnique({ where: { email: emailLc } });
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }
    // Update lastLogin (optional)
    await prisma.user.update({ where: { id: user.id }, data: { updatedAt: new Date() } });

    const token = generateToken(user.id);

    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        role: user.role,
        phone: user.phone
      },
      token
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(401).json({
      success: false,
      message: 'Invalid email or password'
    });
  }
};

// Get user profile (Prisma/SQLite)
const getProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.json({
      success: true,
      user: {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        gender: user.gender,
        phone: user.phone,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch profile' });
  }
};

// Update user profile (Prisma/SQLite)
const updateProfile = async (req, res) => {
  try {
    const updates = req.body;
    const allowedUpdates = ['firstName','lastName','phone','age','gender'];
    const filteredUpdates = {};
    Object.keys(updates || {}).forEach((key) => {
      if (allowedUpdates.includes(key)) {
        filteredUpdates[key] = updates[key];
      }
    });
    const user = await prisma.user.update({ where: { id: req.userId }, data: filteredUpdates });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: user.id,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        phone: user.phone
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
};

module.exports = {
  register,
  login,
  getProfile,
  updateProfile
};
