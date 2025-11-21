// Booking Service - Microservice for Booking Creation
// Part of Lab 2: Microservices Architecture
// Port: 3004
// Lab 2 Part 2: Kafka producer for booking-created events

require('dotenv').config();
const express = require('express');
const session = require('express-session');
const cors = require('cors');
const mongoose = require('mongoose');
const MongoStore = require('connect-mongo');
const { getProducer } = require('../shared/kafka/producer');

const app = express();
let kafkaProducer = null;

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

// Session (MongoDB)
app.use(
  session({
    secret: process.env.SESSION_SECRET || 'supersecretkey',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone',
      collectionName: 'sessions',
      ttl: 2 * 60 * 60
    }),
    cookie: {
      httpOnly: true,
      secure: false,
      maxAge: 1000 * 60 * 60 * 2
    }
  })
);

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone');
    console.log('✅ [Booking Service] Connected to MongoDB');
  } catch (error) {
    console.error('❌ [Booking Service] MongoDB connection failed:', error);
    process.exit(1);
  }
};

const initDB = async () => {
  try {
    await connectDB();

    // Initialize Kafka Producer
    try {
      kafkaProducer = getProducer();
      await kafkaProducer.connect();
      console.log('✅ [Booking Service] Kafka Producer initialized');

      // Make producer available to routes
      app.set('kafkaProducer', kafkaProducer);
    } catch (kafkaError) {
      console.warn('⚠️ [Booking Service] Kafka connection failed, continuing without Kafka:', kafkaError.message);
    }

    const bookingRoutes = require('./routes/booking');
    app.use('/api/bookings', bookingRoutes);

    app.get('/health', (req, res) => {
      res.json({
        status: 'OK',
        service: 'booking-service',
        port: process.env.PORT || 3004,
        timestamp: new Date().toISOString()
      });
    });

    app.get('/', (req, res) => {
      res.json({
        service: 'Booking Service',
        version: '1.0.0',
        description: 'Handles booking creation and publishes Kafka events',
        endpoints: [
          'POST /api/bookings - Create booking (Kafka producer)',
          'GET /api/bookings - Get user bookings',
          'GET /api/bookings/:id - Get booking details'
        ]
      });
    });

    const PORT = process.env.PORT || 3004;
    app.listen(PORT, () => {
      console.log(`🚀 [Booking Service] Server running on http://localhost:${PORT}`);
      console.log(`📋 [Booking Service] Health check: http://localhost:${PORT}/health`);
      console.log(`💾 [Booking Service] Using MongoDB for data & sessions`);
      console.log(`📤 [Booking Service] Kafka producer ${kafkaProducer ? 'ENABLED' : 'DISABLED'}`);
    });

  } catch (error) {
    console.error('❌ [Booking Service] Server initialization failed:', error);
    process.exit(1);
  }
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('📴 [Booking Service] SIGTERM received, shutting down gracefully...');
  if (kafkaProducer) {
    await kafkaProducer.disconnect();
  }
  await mongoose.connection.close();
  process.exit(0);
});

initDB();
