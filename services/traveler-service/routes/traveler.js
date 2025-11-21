// Traveler Routes (MongoDB)
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');

const authenticate = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  if (req.session.userType !== 'traveler') {
    return res.status(403).json({ error: 'Access denied. Travelers only.' });
  }
  next();
};

router.get('/profile', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    res.json({ profile: user });
  } catch (error) {
    console.error('[Traveler Service] Get profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.put('/profile', authenticate, async (req, res) => {
  try {
    const { name, phone_number, about_me, city, country, languages, gender, profile_picture } = req.body;
    const updateFields = {};
    if (name) updateFields.name = name;
    if (phone_number !== undefined) updateFields.phone_number = phone_number;
    if (about_me !== undefined) updateFields.about_me = about_me;
    if (city !== undefined) updateFields.city = city;
    if (country !== undefined) updateFields.country = country;
    if (languages !== undefined) updateFields.languages = languages;
    if (gender !== undefined) updateFields.gender = gender;
    if (profile_picture !== undefined) updateFields.profile_picture = profile_picture;
    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    await User.findByIdAndUpdate(req.session.userId, updateFields);
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('[Traveler Service] Update profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/favorites', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId).populate({
      path: 'favoriteProperties',
      match: { is_active: true },
      populate: { path: 'owner_id', select: 'name' }
    });
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    const favorites = user.favoriteProperties.map(prop => ({
      ...prop.toObject(),
      owner_name: prop.owner_id?.name
    }));
    res.json({ favorites });
  } catch (error) {
    console.error('[Traveler Service] Get favorites error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.post('/favorites/:propertyId', authenticate, async (req, res) => {
  try {
    const { propertyId } = req.params;
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }
    await User.findByIdAndUpdate(
      req.session.userId,
      { $addToSet: { favoriteProperties: propertyId } }
    );
    res.json({ message: 'Added to favorites' });
  } catch (error) {
    console.error('[Traveler Service] Add favorite error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/favorites/:propertyId', authenticate, async (req, res) => {
  try {
    const { propertyId } = req.params;
    await User.findByIdAndUpdate(
      req.session.userId,
      { $pull: { favoriteProperties: propertyId } }
    );
    res.json({ message: 'Removed from favorites' });
  } catch (error) {
    console.error('[Traveler Service] Remove favorite error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/history', authenticate, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const bookings = await Booking.find({
      traveler_id: req.session.userId,
      end_date: { $lt: today }
    })
    .populate('property_id', 'property_name location photos')
    .populate('owner_id', 'name')
    .sort({ end_date: -1 });
    const history = bookings.map(booking => ({
      ...booking.toObject(),
      property_name: booking.property_id?.property_name,
      location: booking.property_id?.location,
      photos: booking.property_id?.photos,
      owner_name: booking.owner_id?.name
    }));
    res.json({ history });
  } catch (error) {
    console.error('[Traveler Service] Get history error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
