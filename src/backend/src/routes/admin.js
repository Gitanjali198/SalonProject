const express = require('express');
const auth = require('../middleware/auth');
const { makeAdmin, listUsers } = require('../controllers/adminController');

const router = express.Router();

// Promote a user to admin.
// Bootstrap: if no admins exist yet, any authenticated user can call this once.
// Thereafter, only existing admins can promote others.
router.post('/make-admin/:userId', auth, makeAdmin);

// List all users (admin only)
router.get('/users', auth, listUsers);

module.exports = router;
