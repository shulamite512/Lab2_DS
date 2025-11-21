// Owner Service - Microservice for Owner Authentication & Property Management
// Part of Lab 2: Microservices Architecture
// Port: 3002

require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const mongoose = require('mongoose');
const MongoStore = require('connect-mongo');
const path = require('path');
const { getProducer } = require('../shared/kafka/producer');
const { KafkaConsumer } = require('../shared/kafka/consumer');

// Create Express app
const app = express();
let kafkaProducer = null;
let kafkaConsumer = null;

// ====== CORS CONFIGURATION ======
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

// ====== MIDDLEWARE ======
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ====== SESSION CONFIGURATION (MongoDB) ======
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'supersecretkey',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone',
      collectionName: 'sessions',
      ttl: 2 * 60 * 60 // 2 hours
    }),
    cookie: {
      httpOnly: true,
      secure: false, // set true if using https
      maxAge: 1000 * 60 * 60 * 2 // 2 hours
    }
  })
);

// ====== DATABASE CONNECTION (MongoDB) ======
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone');
    console.log('✅ [Owner Service] Connected to MongoDB');
  } catch (error) {
    console.error('❌ [Owner Service] MongoDB connection failed:', error);
    process.exit(1);
  }
};

const initDB = async () => {
  try {
    await connectDB();

    // ====== KAFKA SETUP ======
    try {
      // Initialize Kafka Producer (for status updates)
      kafkaProducer = getProducer();
      await kafkaProducer.connect();
      console.log('✅ [Owner Service] Kafka Producer initialized');
      app.set('kafkaProducer', kafkaProducer);

      // Initialize Kafka Consumer (for booking-created events)
      kafkaConsumer = new KafkaConsumer('owner-service-group', ['booking-created']);

      // Handle booking-created events
      kafkaConsumer.onMessage('booking-created', async (data, message) => {
        console.log('📨 [Owner Service] Received booking-created event:', data);
        // The SSE notification is already handled in Booking Service
        // This is just for logging/monitoring or future processing
      });

      await kafkaConsumer.startConsuming();
      console.log('✅ [Owner Service] Kafka Consumer initialized');
    } catch (kafkaError) {
      console.warn('⚠️ [Owner Service] Kafka connection failed, continuing without Kafka:', kafkaError.message);
    }

    // ====== ROUTE IMPORTS ======
    const authRoutes = require('./routes/auth');
    const ownerRoutes = require('./routes/owner');
    const uploadRoutes = require('./routes/upload');

    // ====== ROUTE MOUNTING ======
    app.use('/api/auth', authRoutes);
    app.use('/api/owner', ownerRoutes);
    app.use('/api/upload', uploadRoutes);
    // Accept/Cancel booking routes (Kafka producer in Phase 2)
    app.use('/api/bookings', require('./routes/booking'));

    // Health check endpoint
    app.get('/health', (req, res) => {
      res.json({
        status: 'OK',
        service: 'owner-service',
        port: process.env.PORT || 3002,
        timestamp: new Date().toISOString()
      });
    });

    // Root route
    app.get('/', (req, res) => {
      res.json({
        service: 'Owner Service',
        version: '1.0.0',
        description: 'Handles owner authentication, property management, booking accept/cancel, and SSE notifications',
        endpoints: [
          'POST /api/auth/signup',
          'POST /api/auth/login',
          'POST /api/auth/logout',
          'GET  /api/auth/me',
          'GET  /api/owner/profile',
          'PUT  /api/owner/profile',
          'GET  /api/owner/properties',
          'POST /api/owner/properties',
          'PUT  /api/owner/properties/:id',
          'DELETE /api/owner/properties/:id',
          'GET  /api/owner/dashboard',
          'GET  /api/owner/notifications/stream (SSE)',
          'PUT  /api/bookings/:id/accept',
          'PUT  /api/bookings/:id/cancel',
          'POST /api/upload/property/:id',
          'POST /api/upload/profile'
        ]
      });
    });

    // ====== START SERVER ======
    const PORT = process.env.PORT || 3002;
    app.listen(PORT, () => {
      console.log(`🚀 [Owner Service] Server running on http://localhost:${PORT}`);
      console.log(`📋 [Owner Service] Health check: http://localhost:${PORT}/health`);
      console.log(`💾 [Owner Service] Using MongoDB for data & sessions`);
      console.log(`📤 [Owner Service] Kafka producer ${kafkaProducer ? 'ENABLED' : 'DISABLED'}`);
      console.log(`📥 [Owner Service] Kafka consumer ${kafkaConsumer ? 'ENABLED' : 'DISABLED'}`);
    });

  } catch (error) {
    console.error('❌ [Owner Service] Server initialization failed:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('📴 [Owner Service] SIGTERM received, shutting down gracefully...');
  if (kafkaProducer) {
    await kafkaProducer.disconnect();
  }
  if (kafkaConsumer) {
    await kafkaConsumer.disconnect();
  }
  await mongoose.connection.close();
  process.exit(0);
});

// Initialize DB + start server
initDB();
