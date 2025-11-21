// routes/property.js (MongoDB Version)
const express = require('express');
const router = express.Router();
const Property = require('../models/Property');
const User = require('../models/User');
const { getPropertyImages } = require('../services/pexelsService');

// Helper to detect empty/invalid photos values
function isPhotosEmpty(p) {
  if (!p) return true;
  if (Array.isArray(p)) return p.length === 0;
  return false;
}

// Search properties (available to all users)
router.get('/search', async (req, res) => {
  try {
    const { location, start_date, end_date, guests } = req.query;

    // Build query filter
    const filter = { is_active: true };

    // Filter by location
    if (location) {
      filter.location = { $regex: location, $options: 'i' };
    }

    // Filter by number of guests
    if (guests) {
      filter.max_guests = { $gte: parseInt(guests) };
    }

    // Get properties with owner info
    let properties = await Property.find(filter)
      .populate('owner_id', 'name profile_picture')
      .sort({ createdAt: -1 });

    // TODO: Filter by availability dates (when BlockedDate model is created)
    // For now, check bookings with ACCEPTED status
    if (start_date && end_date) {
      const Booking = require('../models/Booking');
      const conflictingBookings = await Booking.find({
        status: 'ACCEPTED',
        $or: [
          { start_date: { $lte: new Date(end_date) }, end_date: { $gte: new Date(start_date) } }
        ]
      }).distinct('property_id');

      properties = properties.filter(p => !conflictingBookings.some(id => id.equals(p._id)));
    }

    // Add images to properties that don't have them
    const propertiesWithImages = await Promise.all(
      properties.map(async (property) => {
        const propObj = property.toObject();
        propObj.owner_name = property.owner_id?.name;
        propObj.owner_picture = property.owner_id?.profile_picture;

        if (isPhotosEmpty(propObj.photos)) {
          const images = await getPropertyImages(propObj.property_type || 'house', propObj.location);
          propObj.photos = images;
        }
        return propObj;
      })
    );

    res.json({ properties: propertiesWithImages });
  } catch (error) {
    console.error('Search properties error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get property details by ID
router.get('/:propertyId', async (req, res) => {
  try {
    const { propertyId } = req.params;

    const property = await Property.findById(propertyId)
      .populate('owner_id', 'name email profile_picture phone_number');

    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    // TODO: Get blocked dates for this property (when BlockedDate model is created)
    // For now, get accepted bookings as blocked dates
    const Booking = require('../models/Booking');
    const bookings = await Booking.find({ property_id: propertyId, status: 'ACCEPTED' })
      .select('start_date end_date');

    const blockedDates = bookings.map(b => ({
      start_date: b.start_date,
      end_date: b.end_date
    }));

    // Add images if property doesn't have them; persist generated images
    const propObj = property.toObject();
    propObj.owner_name = property.owner_id?.name;
    propObj.owner_email = property.owner_id?.email;
    propObj.owner_picture = property.owner_id?.profile_picture;
    propObj.owner_phone = property.owner_id?.phone_number;

    if (isPhotosEmpty(propObj.photos)) {
      console.log(`[GET /api/properties/:id] photos empty for property ${propertyId}, generating images`);
      const images = await getPropertyImages(propObj.property_type || 'house', propObj.location);
      propObj.photos = images;
      try {
        // Persist generated images
        await Property.findByIdAndUpdate(propertyId, { photos: images });
        console.log(`[GET /api/properties/:id] persisted generated images for property ${propertyId}`);
      } catch (dbErr) {
        console.error('Failed to persist generated images for property', propertyId, dbErr.message);
      }
    }

    res.json({
      property: propObj,
      blockedDates
    });
  } catch (error) {
    console.error('Get property error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all properties (for browsing)
router.get('/', async (req, res) => {
  try {
    console.log('[GET /api/properties] Request received');
    console.log('[GET /api/properties] Querying database...');

    const properties = await Property.find({ is_active: true })
      .populate('owner_id', 'name')
      .sort({ createdAt: -1 })
      .limit(50);

    console.log(`[GET /api/properties] Found ${properties.length} properties`);

    // Add images to properties that don't have them
    const propertiesWithImages = await Promise.all(
      properties.map(async (property) => {
        try {
          const propObj = property.toObject();
          propObj.owner_name = property.owner_id?.name;

          if (isPhotosEmpty(propObj.photos)) {
            console.log(`[GET /api/properties] Fetching images for property ${propObj._id}`);
            const images = await getPropertyImages(
              propObj.property_type || 'house',
              propObj.property_name,
              propObj.location
            );
            propObj.photos = images;
          }
          return propObj;
        } catch (imgError) {
          console.error(`[GET /api/properties] Error processing property ${property._id}:`, imgError);
          // Return property with fallback image
          const propObj = property.toObject();
          propObj.owner_name = property.owner_id?.name;
          propObj.photos = ['https://images.pexels.com/photos/1571460/pexels-photo-1571460.jpeg'];
          return propObj;
        }
      })
    );

    console.log('[GET /api/properties] Sending response with properties');
    res.json({ properties: propertiesWithImages });
  } catch (error) {
    console.error('[GET /api/properties] Error:', error);
    console.error('[GET /api/properties] Error stack:', error.stack);
    res.status(500).json({
      error: 'Server error',
      message: error.message,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

module.exports = router;