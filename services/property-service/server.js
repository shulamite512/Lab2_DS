// Property Service - Microservice for Property Search & Details
// Part of Lab 2: Microservices Architecture
// Port: 3003

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();

// CORS
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176'
];
const allowAll = process.env.ALLOW_ALL_CORS === 'true';

app.use(cors({
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowAll) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) {
      return callback(null, true);
    }
    return callback(new Error('CORS policy: Origin not allowed'));
  },
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone');
    console.log('✅ [Property Service] Connected to MongoDB');
  } catch (error) {
    console.error('❌ [Property Service] MongoDB connection failed:', error);
    process.exit(1);
  }
};

const initDB = async () => {
  try {
    await connectDB();

    const propertyRoutes = require('./routes/property');
    app.use('/api/properties', propertyRoutes);

    app.get('/health', (req, res) => {
      res.json({
        status: 'OK',
        service: 'property-service',
        port: process.env.PORT || 3003,
        timestamp: new Date().toISOString()
      });
    });

    app.get('/', (req, res) => {
      res.json({
        service: 'Property Service',
        version: '1.0.0',
        description: 'Public property search and details API',
        endpoints: [
          'GET /api/properties - List all properties',
          'GET /api/properties/search - Search properties with filters',
          'GET /api/properties/:id - Get property details'
        ]
      });
    });

    const PORT = process.env.PORT || 3003;
    app.listen(PORT, () => {
      console.log(`🚀 [Property Service] Server running on http://localhost:${PORT}`);
      console.log(`📋 [Property Service] Health check: http://localhost:${PORT}/health`);
      console.log(`💾 [Property Service] Using MongoDB for data`);
    });

  } catch (error) {
    console.error('❌ [Property Service] Server initialization failed:', error);
    process.exit(1);
  }
};

initDB();
