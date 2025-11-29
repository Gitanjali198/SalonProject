const Look = require('../models/Look');
let memoryLooks = []; // fallback when MongoDB is not connected

const isMongoAvailable = () => {
  // If mongoose has a connection ready, we consider it available
  try {
    const mongoose = require('mongoose');
    return mongoose.connection && mongoose.connection.readyState === 1;
  } catch {
    return false;
  }
};

exports.getMyLooks = async (req, res) => {
  try {
    if (isMongoAvailable()) {
      const looks = await Look.find({ user: req.userId }).sort({ createdAt: -1 });
      return res.json({ success: true, data: looks });
    }
    const looks = memoryLooks
      .filter(l => l.user === req.userId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return res.json({ success: true, data: looks });
  } catch (e) {
    console.error('getMyLooks error:', e);
    res.status(500).json({ success: false, message: 'Failed to fetch looks' });
  }
};

exports.createLook = async (req, res) => {
  try {
    const { styleId, styleName, originalImageUrl, resultImageUrl, metadata } = req.body;
    if (!styleId || !styleName || !originalImageUrl || !resultImageUrl) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    if (isMongoAvailable()) {
      const look = await Look.create({
        user: req.userId,
        styleId,
        styleName,
        originalImageUrl,
        resultImageUrl,
        metadata: metadata || {}
      });
      return res.status(201).json({ success: true, data: look });
    }

    const look = {
      _id: Date.now().toString(),
      user: req.userId,
      styleId,
      styleName,
      originalImageUrl,
      resultImageUrl,
      metadata: metadata || {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    memoryLooks.unshift(look);
    return res.status(201).json({ success: true, data: look });
  } catch (e) {
    console.error('createLook error:', e);
    res.status(500).json({ success: false, message: 'Failed to create look' });
  }
};

exports.deleteLook = async (req, res) => {
  try {
    const { id } = req.params;
    if (isMongoAvailable()) {
      const deleted = await Look.findOneAndDelete({ _id: id, user: req.userId });
      if (!deleted) return res.status(404).json({ success: false, message: 'Look not found' });
      return res.json({ success: true });
    }
    const before = memoryLooks.length;
    memoryLooks = memoryLooks.filter(l => !(l._id === id && l.user === req.userId));
    if (memoryLooks.length === before) {
      return res.status(404).json({ success: false, message: 'Look not found' });
    }
    return res.json({ success: true });
  } catch (e) {
    console.error('deleteLook error:', e);
    res.status(500).json({ success: false, message: 'Failed to delete look' });
  }
};
