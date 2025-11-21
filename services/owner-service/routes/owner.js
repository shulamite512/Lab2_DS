// routes/owner.js (MongoDB Version)
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const { getPropertyImages } = require('../services/pexelsService');
const notificationService = require('../services/notificationService');

// Authentication middleware
const authenticate = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  if (req.session.userType !== 'owner') {
    return res.status(403).json({ error: 'Access denied. Owners only.' });
  }
  next();
};

// Get owner profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.session.userId).select('-password');
    if (!user) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.json({ profile: user });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update owner profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    const { name, phone_number, location, profile_picture } = req.body;
    const updateFields = {};

    if (name) updateFields.name = name;
    if (phone_number !== undefined) updateFields.phone_number = phone_number;
    if (location !== undefined) updateFields.location = location;
    if (profile_picture !== undefined) updateFields.profile_picture = profile_picture;

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    await User.findByIdAndUpdate(req.session.userId, updateFields);
    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get owner's properties
router.get('/properties', authenticate, async (req, res) => {
  try {
    const properties = await Property.find({ owner_id: req.session.userId }).sort({ createdAt: -1 });

    // Helper to detect empty/invalid photos values
    const isPhotosEmpty = (p) => {
      if (!p) return true;
      if (Array.isArray(p)) return p.length === 0;
      return false;
    };

    // Add images to properties that don't have them
    const propertiesWithImages = await Promise.all(
      properties.map(async (property) => {
        const propObj = property.toObject();
        if (isPhotosEmpty(propObj.photos)) {
          const images = await getPropertyImages(propObj.property_type || 'house', propObj.location);
          propObj.photos = images;
        }
        return propObj;
      })
    );

    res.json({ properties: propertiesWithImages });
  } catch (error) {
    console.error('Get properties error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create property
router.post('/properties', authenticate, async (req, res) => {
  try {
    const {
      property_name,
      property_type,
      location,
      description,
      price_per_night,
      bedrooms,
      bathrooms,
      max_guests,
      amenities,
      photos,
      availability_start,
      availability_end,
      street_address,
      city,
      state,
      zip_code,
      check_in_time,
      check_out_time
    } = req.body;

    // Validation
    if (!property_name || !property_type || !location || !price_per_night || !bedrooms || !bathrooms || !max_guests) {
      return res.status(400).json({ error: 'Required fields are missing' });
    }

    // Generate images if not provided
    let propertyPhotos = photos;
    if (!propertyPhotos || (Array.isArray(propertyPhotos) && propertyPhotos.length === 0)) {
      propertyPhotos = await getPropertyImages(property_type, location);
    }

    const property = new Property({
      owner_id: req.session.userId,
      property_name,
      property_type,
      location,
      description: description || null,
      price_per_night,
      bedrooms,
      bathrooms,
      max_guests,
      amenities: amenities || null,
      photos: propertyPhotos,
      availability_start: availability_start || null,
      availability_end: availability_end || null,
      street_address: street_address || null,
      city: city || null,
      state: state || null,
      zip_code: zip_code || null,
      check_in_time: check_in_time || '15:00:00',
      check_out_time: check_out_time || '11:00:00'
    });

    await property.save();

    res.status(201).json({
      message: 'Property created successfully',
      propertyId: property._id
    });
  } catch (error) {
    console.error('Create property error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update property
router.put('/properties/:propertyId', authenticate, async (req, res) => {
  try {
    const { propertyId } = req.params;

    // Verify ownership
    const property = await Property.findOne({ _id: propertyId, owner_id: req.session.userId });
    if (!property) {
      return res.status(404).json({ error: 'Property not found or access denied' });
    }

    const {
      property_name,
      property_type,
      location,
      description,
      price_per_night,
      bedrooms,
      bathrooms,
      max_guests,
      amenities,
      photos,
      availability_start,
      availability_end,
      is_active,
      street_address,
      city,
      state,
      zip_code,
      check_in_time,
      check_out_time
    } = req.body;

    const updateFields = {};

    if (property_name) updateFields.property_name = property_name;
    if (property_type) updateFields.property_type = property_type;
    if (location) updateFields.location = location;
    if (description !== undefined) updateFields.description = description;
    if (price_per_night) updateFields.price_per_night = price_per_night;
    if (bedrooms) updateFields.bedrooms = bedrooms;
    if (bathrooms) updateFields.bathrooms = bathrooms;
    if (max_guests) updateFields.max_guests = max_guests;
    if (amenities !== undefined) updateFields.amenities = amenities;
    if (photos !== undefined) updateFields.photos = photos;
    if (availability_start !== undefined) updateFields.availability_start = availability_start;
    if (availability_end !== undefined) updateFields.availability_end = availability_end;
    if (is_active !== undefined) updateFields.is_active = is_active;
    if (street_address !== undefined) updateFields.street_address = street_address;
    if (city !== undefined) updateFields.city = city;
    if (state !== undefined) updateFields.state = state;
    if (zip_code !== undefined) updateFields.zip_code = zip_code;
    if (check_in_time !== undefined) updateFields.check_in_time = check_in_time || '15:00:00';
    if (check_out_time !== undefined) updateFields.check_out_time = check_out_time || '11:00:00';

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    await Property.findByIdAndUpdate(propertyId, updateFields);
    res.json({ message: 'Property updated successfully' });
  } catch (error) {
    console.error('Update property error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete property
router.delete('/properties/:propertyId', authenticate, async (req, res) => {
  try {
    const { propertyId } = req.params;

    // Verify ownership and delete
    const property = await Property.findOneAndDelete({ _id: propertyId, owner_id: req.session.userId });
    if (!property) {
      return res.status(404).json({ error: 'Property not found or access denied' });
    }

    res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    console.error('Delete property error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get dashboard data (recent bookings and requests)
router.get('/dashboard', authenticate, async (req, res) => {
  try {
    // Get recent booking requests
    const requests = await Booking.find({ owner_id: req.session.userId, status: 'PENDING' })
      .populate('property_id', 'property_name')
      .populate('traveler_id', 'name email')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get previous bookings
    const previousBookings = await Booking.find({
      owner_id: req.session.userId,
      status: { $in: ['ACCEPTED', 'CANCELLED'] }
    })
      .populate('property_id', 'property_name')
      .populate('traveler_id', 'name')
      .sort({ createdAt: -1 })
      .limit(20);

    // Map to expected format
    const formattedRequests = requests.map(b => ({
      ...b.toObject(),
      property_name: b.property_id?.property_name,
      traveler_name: b.traveler_id?.name,
      traveler_email: b.traveler_id?.email
    }));

    const formattedPrevious = previousBookings.map(b => ({
      ...b.toObject(),
      property_name: b.property_id?.property_name,
      traveler_name: b.traveler_id?.name
    }));

    res.json({
      pendingRequests: formattedRequests,
      previousBookings: formattedPrevious
    });
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// SSE endpoint for owner notifications
router.get('/notifications/stream', authenticate, (req, res) => {
  // Only owners should subscribe
  if (req.session.userType !== 'owner') {
    return res.status(403).end();
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive'
  });
  res.write('\n');

  notificationService.register(req.session.userId, res);
});

// Debug: show number of SSE clients registered for this owner (test-only)
router.get('/notifications/debug', authenticate, (req, res) => {
  try {
    if (req.session.userType !== 'owner') return res.status(403).json({ error: 'Owners only' });
    const count = notificationService.getClientCount(req.session.userId);
    res.json({ connected: count });
  } catch (err) {
    console.error('Notifications debug error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;