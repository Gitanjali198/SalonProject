const express = require('express');
const auth = require('../middleware/auth');
const { getMyLooks, createLook, deleteLook } = require('../controllers/lookController');

const router = express.Router();

// All routes protected
router.get('/my', auth, getMyLooks);
router.post('/', auth, createLook);
router.delete('/:id', auth, deleteLook);

module.exports = router;
