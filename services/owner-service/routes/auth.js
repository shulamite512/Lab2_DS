// Owner Service - Authentication Routes (MongoDB Version)
// Handles: Signup, Login, Logout, Get Current User (Owners only)

const express = require('express');
const bcrypt = require('bcryptjs');
const router = express.Router();
const User = require('../models/User');

// Signup endpoint (Owner only)
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password, user_type, location } = req.body;

    // Validation
    if (!name || !email || !password || !user_type) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Only allow owner signup in this service
    if (user_type !== 'owner') {
      return res.status(400).json({ error: 'This service only handles owner registration. Please use the traveler service for traveler registration.' });
    }

    // Check if user exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(409).json({ error: 'User already exists' });
    }

    // Hash password (Lab 2 Part 3: Password encryption requirement)
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      user_type: 'owner',
      location: location || null
    });
    await user.save();

    res.status(201).json({
      message: 'Owner account created successfully',
      userId: user._id,
      user_type: 'owner'
    });
  } catch (error) {
    console.error('[Owner Service] Signup error:', error);
    res.status(500).json({ error: 'Server error during signup' });
  }
});

// Login endpoint (Owner only)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Only allow owners to login via this service
    if (user.user_type !== 'owner') {
      return res.status(403).json({ error: 'Access denied. This service is for owners only. Please use the traveler service.' });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Create session (Lab 2 Part 3: Sessions stored in MongoDB)
    req.session.userId = user._id.toString();
    req.session.userType = user.user_type;

    res.json({
      message: 'Login successful',
      user: user.toJSON()
    });
  } catch (error) {
    console.error('[Owner Service] Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
});

// Logout endpoint
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ error: 'Failed to logout' });
    }
    res.clearCookie('connect.sid');
    res.json({ message: 'Logout successful' });
  });
});

// Get current user
router.get('/me', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const user = await User.findById(req.session.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Ensure user is an owner
    if (user.user_type !== 'owner') {
      return res.status(403).json({ error: 'Access denied' });
    }

    res.json({ user });
  } catch (error) {
    console.error('[Owner Service] Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
