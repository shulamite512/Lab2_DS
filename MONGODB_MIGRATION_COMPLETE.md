# MongoDB Migration - Complete Guide

## What Changed: MySQL → MongoDB

### 1. Dependencies Changed
**Before (MySQL):**
```json
"mysql2": "^3.15.3"
```

**After (MongoDB):**
```json
"mongoose": "^8.0.0",
"connect-mongo": "^5.1.0"
```

### 2. Connection Method Changed

**Before (MySQL):**
```javascript
const mysql = require('mysql2/promise');
const db = await mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'airbnb_clone'
});
```

**After (MongoDB):**
```javascript
const mongoose = require('mongoose');
await mongoose.connect('mongodb://localhost:27017/airbnb_clone');
```

### 3. Session Storage Changed

**Before (In-memory sessions):**
```javascript
app.use(session({
  secret: 'supersecretkey',
  resave: false,
  saveUninitialized: false
}));
```

**After (MongoDB sessions - Lab 2 Part 3):**
```javascript
const MongoStore = require('connect-mongo');
app.use(session({
  secret: 'supersecretkey',
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: 'mongodb://localhost:27017/airbnb_clone',
    collectionName: 'sessions',
    ttl: 2 * 60 * 60
  })
}));
```

### 4. Database Queries Changed

**Before (MySQL with SQL queries):**
```javascript
const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
const user = users[0];
```

**After (MongoDB with Mongoose):**
```javascript
const User = require('./models/User');
const user = await User.findOne({ email });
```

---

## How to Setup MongoDB

### Option 1: MongoDB Atlas (Cloud - FREE)

1. Go to: https://www.mongodb.com/cloud/atlas/register
2. Create free M0 cluster (512MB)
3. Create database user (username: `admin`, password: set one)
4. Whitelist IP: `0.0.0.0/0` (allow all for development)
5. Get connection string:
   ```
   mongodb+srv://admin:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/airbnb_clone?retryWrites=true&w=majority
   ```
6. Update all service `.env` files:
   ```
   MONGODB_URI=mongodb+srv://admin:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/airbnb_clone
   ```

### Option 2: Local MongoDB

1. Download: https://www.mongodb.com/try/download/community
2. Install (default settings)
3. MongoDB runs as Windows service automatically
4. Connection string:
   ```
   MONGODB_URI=mongodb://localhost:27017/airbnb_clone
   ```

---

## Install Dependencies (All Services)

```bash
# Traveler Service
cd services/traveler-service
npm install mongoose@8.0.0 connect-mongo@5.1.0
npm uninstall mysql2

# Owner Service
cd ../owner-service
npm install mongoose@8.0.0 connect-mongo@5.1.0
npm uninstall mysql2

# Property Service
cd ../property-service
npm install mongoose@8.0.0
npm uninstall mysql2

# Booking Service
cd ../booking-service
npm install mongoose@8.0.0 connect-mongo@5.1.0
npm uninstall mysql2
```

---

## Updated Files Summary

### Traveler Service ✅
- ✅ `package.json` - mongoose + connect-mongo
- ✅ `.env` - MONGODB_URI
- ✅ `server.js` - MongoDB connection + MongoStore sessions
- ✅ `models/User.js` - Mongoose schema
- ✅ `models/Property.js` - Mongoose schema
- ✅ `models/Booking.js` - Mongoose schema
- 🔄 `routes/auth.js` - Need to update to use Mongoose models
- 🔄 `routes/traveler.js` - Need to update to use Mongoose models

### Next: I'll provide complete updated route files that use Mongoose

---

## MongoDB Collections

Your MongoDB database will have these collections:
- `users` - User accounts (travelers + owners)
- `properties` - Property listings
- `bookings` - Booking requests
- `sessions` - Express sessions (auto-managed by connect-mongo)
- `blockedDates` - (if needed, or embedded in properties)

---

## Testing MongoDB Connection

```bash
# Start a service
cd services/traveler-service
npm start

# Should see:
✅ [Traveler Service] Connected to MongoDB
💾 [Traveler Service] Using MongoDB for data & sessions
```

---

## Next Steps

1. ✅ Setup MongoDB (Atlas or Local)
2. ✅ Update `.env` files with MONGODB_URI
3. ✅ Install mongoose + connect-mongo in all services
4. 🔄 Update route files to use Mongoose (I'll provide these)
5. 🔄 Test all services

**I'm now creating the updated route files for you...**
