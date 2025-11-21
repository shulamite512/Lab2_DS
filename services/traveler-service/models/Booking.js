// Booking Model - MongoDB Schema
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  property_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true
  },
  traveler_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  owner_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  start_date: {
    type: Date,
    required: true
  },
  end_date: {
    type: Date,
    required: true
  },
  number_of_guests: {
    type: Number,
    required: true
  },
  total_price: {
    type: Number,
    required: true
  },
  status: {
    type: String,
    enum: ['PENDING', 'ACCEPTED', 'CANCELLED'],
    default: 'PENDING'
  }
}, {
  timestamps: true
});

// Indexes
bookingSchema.index({ traveler_id: 1, status: 1 });
bookingSchema.index({ owner_id: 1, status: 1 });
bookingSchema.index({ property_id: 1 });

const Booking = mongoose.model('Booking', bookingSchema);

module.exports = Booking;
