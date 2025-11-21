// Traveler Service - MongoDB Version
// Lab 2 Part 3: MongoDB with Mongoose + connect-mongo for sessions
require('dotenv').config();
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const cors = require('cors');
const mongoose = require('mongoose');
const { KafkaConsumer } = require('../shared/kafka/consumer');

const app = express();
let kafkaConsumer = null;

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
    console.log('✅ [Traveler Service] Connected to MongoDB');
  } catch (error) {
    console.error('❌ [Traveler Service] MongoDB connection failed:', error);
    process.exit(1);
  }
};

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

const authRoutes = require('./routes/auth');
const travelerRoutes = require('./routes/traveler');

app.use('/api/auth', authRoutes);
app.use('/api/traveler', travelerRoutes);

app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    service: 'traveler-service',
    database: 'MongoDB',
    port: process.env.PORT || 3001,
    timestamp: new Date().toISOString()
  });
});

app.get('/', (req, res) => {
  res.json({
    service: 'Traveler Service (MongoDB)',
    version: '2.0.0',
    database: 'MongoDB with Mongoose',
    endpoints: [
      'POST /api/auth/signup',
      'POST /api/auth/login',
      'POST /api/auth/logout',
      'GET  /api/auth/me',
      'GET  /api/traveler/profile',
      'PUT  /api/traveler/profile',
      'GET  /api/traveler/favorites',
      'POST /api/traveler/favorites/:propertyId',
      'DELETE /api/traveler/favorites/:propertyId',
      'GET  /api/traveler/history'
    ]
  });
});

const startServer = async () => {
  await connectDB();

  // ====== KAFKA SETUP ======
  try {
    // Initialize Kafka Consumer (for booking-status-update events)
    kafkaConsumer = new KafkaConsumer('traveler-service-group', ['booking-status-update']);

    // Handle booking-status-update events
    kafkaConsumer.onMessage('booking-status-update', async (data, message) => {
      console.log('📨 [Traveler Service] Received booking-status-update event:', data);
      // Traveler can now see the updated status when they fetch their bookings
      // In a real system, we might send push notifications, emails, etc.
    });

    await kafkaConsumer.startConsuming();
    console.log('✅ [Traveler Service] Kafka Consumer initialized');
  } catch (kafkaError) {
    console.warn('⚠️ [Traveler Service] Kafka connection failed, continuing without Kafka:', kafkaError.message);
  }

  const PORT = process.env.PORT || 3001;
  app.listen(PORT, () => {
    console.log(`🚀 [Traveler Service] Server running on http://localhost:${PORT}`);
    console.log(`📋 [Traveler Service] Health check: http://localhost:${PORT}/health`);
    console.log(`💾 [Traveler Service] Using MongoDB for data & sessions`);
    console.log(`📥 [Traveler Service] Kafka consumer ${kafkaConsumer ? 'ENABLED' : 'DISABLED'}`);
  });
};

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('📴 [Traveler Service] SIGTERM received, shutting down gracefully...');
  if (kafkaConsumer) {
    await kafkaConsumer.disconnect();
  }
  await mongoose.connection.close();
  process.exit(0);
});

startServer();
