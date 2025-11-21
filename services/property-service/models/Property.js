// Property Model - MongoDB Schema
const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  owner_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  property_name: {
    type: String,
    required: true,
    trim: true
  },
  property_type: {
    type: String,
    required: true
  },
  location: {
    type: String,
    required: true
  },
  street_address: String,
  city: String,
  state: String,
  zip_code: String,
  description: String,
  price_per_night: {
    type: Number,
    required: true
  },
  bedrooms: {
    type: Number,
    default: 1
  },
  bathrooms: {
    type: Number,
    default: 1
  },
  max_guests: {
    type: Number,
    default: 2
  },
  check_in_time: {
    type: String,
    default: '15:00:00'
  },
  check_out_time: {
    type: String,
    default: '11:00:00'
  },
  amenities: String,
  photos: {
    type: [String], // Array of photo URLs
    default: []
  },
  availability_start: Date,
  availability_end: Date,
  is_active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes
propertySchema.index({ owner_id: 1 });
propertySchema.index({ location: 1 });
propertySchema.index({ is_active: 1 });

const Property = mongoose.model('Property', propertySchema);

module.exports = Property;
