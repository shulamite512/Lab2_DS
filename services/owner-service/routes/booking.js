// Owner Service - Booking Routes (Accept/Cancel) - MongoDB Version
// Handles: Owner accepting or canceling booking requests
// Lab 2 Part 2: Will publish Kafka events when owner accepts/cancels

const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const notificationService = require('../services/notificationService');

// Authentication middleware
const authenticateOwner = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  if (req.session.userType !== 'owner') {
    return res.status(403).json({ error: 'Access denied. Owners only.' });
  }
  next();
};

// Accept booking
router.put('/:bookingId/accept', authenticateOwner, async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Verify booking belongs to this owner
    const booking = await Booking.findOne({ _id: bookingId, owner_id: req.session.userId });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found or access denied' });
    }

    if (booking.status !== 'PENDING') {
      return res.status(400).json({ error: 'Booking is not in pending status' });
    }

    // Update booking status to ACCEPTED
    booking.status = 'ACCEPTED';
    await booking.save();

    // TODO: Block dates for this property (when BlockedDate model is created)
    // For now, bookings with ACCEPTED status will be checked for date conflicts

    // Publish Kafka event: booking-status-update
    try {
      const kafkaProducer = req.app.get('kafkaProducer');
      if (kafkaProducer) {
        await kafkaProducer.publishBookingStatusUpdate({
          bookingId: booking._id,
          status: 'ACCEPTED',
          property_id: booking.property_id,
          traveler_id: booking.traveler_id,
          owner_id: req.session.userId
        });
      }
    } catch (kafkaError) {
      console.error('[Owner Service] Failed to publish booking-status-update event:', kafkaError);
      // Don't fail the request if Kafka fails
    }

    res.json({
      message: 'Booking accepted successfully',
      bookingId: booking._id,
      status: 'ACCEPTED'
    });
  } catch (error) {
    console.error('[Owner Service] Accept booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Cancel booking
router.put('/:bookingId/cancel', authenticateOwner, async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Verify booking belongs to this owner
    const booking = await Booking.findOne({ _id: bookingId, owner_id: req.session.userId });
    if (!booking) {
      return res.status(404).json({ error: 'Booking not found or access denied' });
    }

    // Update booking status to CANCELLED
    booking.status = 'CANCELLED';
    await booking.save();

    // TODO: Remove blocked dates if they exist (when BlockedDate model is created)

    // Publish Kafka event: booking-status-update
    try {
      const kafkaProducer = req.app.get('kafkaProducer');
      if (kafkaProducer) {
        await kafkaProducer.publishBookingStatusUpdate({
          bookingId: booking._id,
          status: 'CANCELLED',
          property_id: booking.property_id,
          traveler_id: booking.traveler_id,
          owner_id: req.session.userId
        });
      }
    } catch (kafkaError) {
      console.error('[Owner Service] Failed to publish booking-status-update event:', kafkaError);
      // Don't fail the request if Kafka fails
    }

    res.json({
      message: 'Booking cancelled successfully',
      bookingId: booking._id,
      status: 'CANCELLED'
    });
  } catch (error) {
    console.error('[Owner Service] Cancel booking error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
