// routes/booking.js (MongoDB Version)
const express = require('express');
const router = express.Router();
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const notificationService = require('../services/notificationService');

// Authentication middleware
const authenticate = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
};

// Create booking (Traveler only)
router.post('/', authenticate, async (req, res) => {
  try {
    if (req.session.userType !== 'traveler') {
      return res.status(403).json({ error: 'Only travelers can create bookings' });
    }

    const { property_id, start_date, end_date, number_of_guests } = req.body;

    // Validation
    if (!property_id || !start_date || !end_date || !number_of_guests) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Get property details and verify it exists
    const property = await Property.findOne({ _id: property_id, is_active: true });
    if (!property) {
      return res.status(404).json({ error: 'Property not found or not available' });
    }

    // Check if property can accommodate the guests
    if (number_of_guests > property.max_guests) {
      return res.status(400).json({ error: 'Number of guests exceeds property capacity' });
    }

    // Check if dates are available (check for accepted bookings)
    const conflicts = await Booking.find({
      property_id,
      status: 'ACCEPTED',
      $or: [
        { start_date: { $lte: new Date(end_date) }, end_date: { $gte: new Date(start_date) } }
      ]
    });

    if (conflicts.length > 0) {
      return res.status(409).json({ error: 'Property is not available for selected dates' });
    }

    // Calculate total price
    const startDate = new Date(start_date);
    const endDate = new Date(end_date);
    const nights = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    const total_price = nights * property.price_per_night;

    // Create booking
    const booking = new Booking({
      property_id,
      traveler_id: req.session.userId,
      owner_id: property.owner_id,
      start_date,
      end_date,
      number_of_guests,
      total_price,
      status: 'PENDING'
    });
    await booking.save();

    // Notify owner via SSE if connected
    try {
      const notifyResult = notificationService.sendNotification(property.owner_id.toString(), 'new_booking', {
        bookingId: booking._id,
        property_id,
        traveler_id: req.session.userId,
        start_date,
        end_date,
        total_price
      });
      console.log(`Notification send attempted for owner ${property.owner_id}, booking ${booking._id}, delivered=${notifyResult}`);
    } catch (e) {
      // ignore notification errors
    }

    // Publish Kafka event: booking-created
    try {
      const kafkaProducer = req.app.get('kafkaProducer');
      if (kafkaProducer) {
        await kafkaProducer.publishBookingCreated({
          bookingId: booking._id,
          property_id,
          traveler_id: req.session.userId,
          owner_id: property.owner_id,
          start_date,
          end_date,
          number_of_guests,
          total_price,
          status: 'PENDING'
        });
      }
    } catch (kafkaError) {
      console.error('Failed to publish booking-created event:', kafkaError);
      // Don't fail the request if Kafka fails
    }

    res.status(201).json({
      message: 'Booking request created successfully',
      bookingId: booking._id,
      status: 'PENDING',
      total_price
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get bookings for current user
router.get('/', authenticate, async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};

    // Filter by user type
    if (req.session.userType === 'traveler') {
      filter.traveler_id = req.session.userId;
    } else {
      filter.owner_id = req.session.userId;
    }

    // Filter by status if provided
    if (status) {
      filter.status = status.toUpperCase();
    }

    // Get bookings with populated fields
    let bookings;
    if (req.session.userType === 'traveler') {
      bookings = await Booking.find(filter)
        .populate('property_id', 'property_name location photos')
        .populate('owner_id', 'name')
        .sort({ createdAt: -1 });

      // Format response
      bookings = bookings.map(b => ({
        ...b.toObject(),
        property_name: b.property_id?.property_name,
        location: b.property_id?.location,
        photos: b.property_id?.photos,
        owner_name: b.owner_id?.name
      }));
    } else {
      bookings = await Booking.find(filter)
        .populate('property_id', 'property_name location')
        .populate('traveler_id', 'name email')
        .sort({ createdAt: -1 });

      // Format response
      bookings = bookings.map(b => ({
        ...b.toObject(),
        property_name: b.property_id?.property_name,
        location: b.property_id?.location,
        traveler_name: b.traveler_id?.name,
        traveler_email: b.traveler_id?.email
      }));
    }

    res.json({ bookings });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get booking by ID
router.get('/:bookingId', authenticate, async (req, res) => {
  try {
    const { bookingId } = req.params;

    const booking = await Booking.findOne({
      _id: bookingId,
      $or: [{ traveler_id: req.session.userId }, { owner_id: req.session.userId }]
    })
      .populate('property_id', 'property_name location photos amenities')
      .populate('owner_id', 'name email')
      .populate('traveler_id', 'name email');

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found or access denied' });
    }

    const bookingObj = booking.toObject();
    bookingObj.property_name = booking.property_id?.property_name;
    bookingObj.location = booking.property_id?.location;
    bookingObj.photos = booking.property_id?.photos;
    bookingObj.amenities = booking.property_id?.amenities;
    bookingObj.owner_name = booking.owner_id?.name;
    bookingObj.owner_email = booking.owner_id?.email;
    bookingObj.traveler_name = booking.traveler_id?.name;
    bookingObj.traveler_email = booking.traveler_id?.email;

    res.json({ booking: bookingObj });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Accept booking (Owner only)
router.put('/:bookingId/accept', authenticate, async (req, res) => {
  try {
    if (req.session.userType !== 'owner') {
      return res.status(403).json({ error: 'Only owners can accept bookings' });
    }

    const { bookingId } = req.params;

    // Get booking details
    const booking = await Booking.findOne({
      _id: bookingId,
      owner_id: req.session.userId,
      status: 'PENDING'
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found, already processed, or access denied' });
    }

    // Check for date conflicts one more time (check for other accepted bookings)
    const conflicts = await Booking.find({
      property_id: booking.property_id,
      status: 'ACCEPTED',
      _id: { $ne: bookingId }, // exclude current booking
      $or: [
        { start_date: { $lte: booking.end_date }, end_date: { $gte: booking.start_date } }
      ]
    });

    if (conflicts.length > 0) {
      return res.status(409).json({ error: 'Dates are no longer available' });
    }

    // Update booking status
    booking.status = 'ACCEPTED';
    await booking.save();

    // TODO: Block dates (when BlockedDate model is created)

    res.json({ message: 'Booking accepted successfully' });
  } catch (error) {
    console.error('Accept booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Cancel booking (Owner or Traveler)
router.put('/:bookingId/cancel', authenticate, async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Get booking details
    const booking = await Booking.findOne({
      _id: bookingId,
      $or: [{ owner_id: req.session.userId }, { traveler_id: req.session.userId }]
    });

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found or access denied' });
    }

    if (booking.status === 'CANCELLED') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }

    // Update booking status
    booking.status = 'CANCELLED';
    await booking.save();

    // TODO: Release blocked dates if booking was accepted (when BlockedDate model is created)

    res.json({ message: 'Booking cancelled successfully' });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;