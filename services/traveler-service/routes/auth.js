// Traveler Service - Authentication Routes (MongoDB Version)
const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const User = require('../models/User');

router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, user_type, location } = req.body;
    if (!name || !email || !password || !user_type) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (user_type !== 'traveler') {
      return res.status(400).json({ error: 'This service only handles traveler registration' });
    }
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ error: 'User already exists' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      user_type: 'traveler',
      location: location || null
    });
    await user.save();
    res.status(201).json({
      message: 'Traveler account created successfully',
      userId: user._id,
      user_type: 'traveler'
    });
  } catch (error) {
    console.error('[Traveler Service] Signup error:', error);
    res.status(500).json({ error: 'Server error during signup' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (user.user_type !== 'traveler') {
      return res.status(403).json({ error: 'Access denied. This service is for travelers only' });
    }
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    req.session.userId = user._id.toString();
    req.session.userType = user.user_type;
    res.json({
      message: 'Login successful',
      user: user.toJSON()
    });
  } catch (error) {
    console.error('[Traveler Service] Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to logout' });
    }
    res.clearCookie('connect.sid');
    res.json({ message: 'Logout successful' });
  });
});

router.get('/me', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    const user = await User.findById(req.session.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    if (user.user_type !== 'traveler') {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json({ user });
  } catch (error) {
    console.error('[Traveler Service] Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
