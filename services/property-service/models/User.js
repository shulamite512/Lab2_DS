// User Model - MongoDB Schema for Travelers
// Lab 2 Part 3: MongoDB with encrypted passwords

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true
    // Already hashed with bcrypt before saving
  },
  user_type: {
    type: String,
    enum: ['traveler', 'owner'],
    default: 'traveler'
  },
  location: {
    type: String,
    trim: true
  },
  phone_number: {
    type: String,
    trim: true
  },
  about_me: {
    type: String
  },
  city: {
    type: String,
    trim: true
  },
  country: {
    type: String,
    trim: true
  },
  languages: {
    type: String
  },
  gender: {
    type: String,
    enum: ['male', 'female', 'other', null],
    default: null
  },
  profile_picture: {
    type: String
  },
  // Traveler-specific: embedded favorites array
  favoriteProperties: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property'
  }]
}, {
  timestamps: true // Creates createdAt and updatedAt automatically
});

// Index for faster queries
userSchema.index({ email: 1 });
userSchema.index({ user_type: 1 });

// Method to compare passwords
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Don't return password in JSON responses
userSchema.methods.toJSON = function() {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

const User = mongoose.model('User', userSchema);

module.exports = User;
