# Quick Start Guide - Airbnb Clone (Lab 2)

## Prerequisites

- ✅ Node.js (v14+)
- ✅ MongoDB (Local or Atlas)
- ✅ Docker (for Kafka)
- ✅ Python 3.8+ (for AI Agent)

---

## Step 1: Install Shared Dependencies

**IMPORTANT:** First, install kafkajs in the shared directory:

```bash
cd services/shared
npm install kafkajs@2.2.4
cd ../..
```

## Step 2: Start Kafka

```bash
# Start Kafka + Zookeeper using Docker Compose
docker-compose -f docker-compose.kafka.yml up -d

# Verify containers are running
docker ps

# Expected output:
# - zookeeper (port 2181)
# - kafka (port 9092)
```

**Wait 30 seconds** for Kafka to fully start before proceeding.

---

## Step 3: Configure MongoDB

### Option A: Local MongoDB (Windows)
- MongoDB should be running as a Windows service
- Default connection: `mongodb://localhost:27017/airbnb_clone`
- No additional setup needed

### Option B: MongoDB Atlas (Cloud)
1. Get your connection string from MongoDB Atlas
2. Update `.env` files in all services:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/airbnb_clone
   ```

---

## Step 4: Start All Services

Open **5 separate terminal windows**:

### Terminal 1: Traveler Service (Port 3001)
```bash
cd services/traveler-service
npm install
npm start
```

**Expected output:**
```
✅ [Traveler Service] Connected to MongoDB
✅ [Traveler Service] Kafka Consumer initialized
🚀 [Traveler Service] Server running on http://localhost:3001
📥 [Traveler Service] Kafka consumer ENABLED
🎧 [Kafka] Consumer is now listening for messages...
```

### Terminal 2: Owner Service (Port 3002)
```bash
cd services/owner-service
npm install
npm start
```

**Expected output:**
```
✅ [Owner Service] Connected to MongoDB
✅ [Owner Service] Kafka Producer initialized
✅ [Owner Service] Kafka Consumer initialized
🚀 [Owner Service] Server running on http://localhost:3002
📤 [Owner Service] Kafka producer ENABLED
📥 [Owner Service] Kafka consumer ENABLED
```

### Terminal 3: Property Service (Port 3003)
```bash
cd services/property-service
npm install
npm start
```

**Expected output:**
```
✅ [Property Service] Connected to MongoDB
🚀 [Property Service] Server running on http://localhost:3003
```

### Terminal 4: Booking Service (Port 3004)
```bash
cd services/booking-service
npm install
npm start
```

**Expected output:**
```
✅ [Booking Service] Connected to MongoDB
✅ [Booking Service] Kafka Producer initialized
🚀 [Booking Service] Server running on http://localhost:3004
📤 [Booking Service] Kafka producer ENABLED
```

### Terminal 5: AI Agent Service (Port 8000)
```bash
cd services/ai-agent-service
pip install -r requirements.txt
python ai_agent.py
```

**Expected output:**
```
INFO:     Started server process
INFO:     Uvicorn running on http://127.0.0.1:8000
```

---

## Step 5: Verify Services

Run these health checks:

```bash
curl http://localhost:3001/health  # Traveler Service
curl http://localhost:3002/health  # Owner Service
curl http://localhost:3003/health  # Property Service
curl http://localhost:3004/health  # Booking Service
curl http://localhost:8000/health  # AI Agent Service
```

All should return `{"status": "OK", ...}`

---

## Step 6: Start Frontend (Optional)

```bash
cd airbnb-ui
npm install
npm run dev
```

Frontend will run on: `http://localhost:5173`

---

## Service Ports Summary

| Service | Port | Kafka Role | Purpose |
|---------|------|-----------|---------|
| **Traveler** | 3001 | Consumer | Auth, Profile, Favorites |
| **Owner** | 3002 | Producer + Consumer | Properties, Bookings |
| **Property** | 3003 | - | Property Search |
| **Booking** | 3004 | Producer | Booking Creation |
| **AI Agent** | 8000 | - | Travel Planning |

---

## Testing Kafka Flow

### Test 1: Create a Booking

1. **Login as Traveler:**
   ```bash
   curl -X POST http://localhost:3001/api/auth/login \
     -H "Content-Type: application/json" \
     -c cookies.txt \
     -d '{"email":"traveler@test.com","password":"test123"}'
   ```

2. **Create Booking:**
   ```bash
   curl -X POST http://localhost:3004/api/bookings \
     -H "Content-Type: application/json" \
     -b cookies.txt \
     -d '{
       "property_id": "PROPERTY_ID",
       "start_date": "2025-02-01",
       "end_date": "2025-02-05",
       "number_of_guests": 2
     }'
   ```

3. **Check Booking Service Terminal:**
   ```
   📤 [Kafka] Published booking-created event: BOOKING_ID
   ```

4. **Check Owner Service Terminal:**
   ```
   📨 [Owner Service] Received booking-created event
   ```

### Test 2: Accept Booking

1. **Login as Owner:**
   ```bash
   curl -X POST http://localhost:3002/api/auth/login \
     -H "Content-Type: application/json" \
     -c owner_cookies.txt \
     -d '{"email":"owner@test.com","password":"test123"}'
   ```

2. **Accept Booking:**
   ```bash
   curl -X PUT http://localhost:3002/api/bookings/BOOKING_ID/accept \
     -b owner_cookies.txt
   ```

3. **Check Owner Service Terminal:**
   ```
   📤 [Kafka] Published booking-status-update event: BOOKING_ID -> ACCEPTED
   ```

4. **Check Traveler Service Terminal:**
   ```
   📨 [Traveler Service] Received booking-status-update event
   ```

---

## Troubleshooting

### Issue: "Kafka connection failed"

**Solution:**
```bash
# Check Kafka is running
docker ps | grep kafka

# Restart Kafka if needed
docker-compose -f docker-compose.kafka.yml down
docker-compose -f docker-compose.kafka.yml up -d

# Wait 30 seconds, then restart services
```

### Issue: "MongoDB connection failed"

**Solution:**
```bash
# Check MongoDB is running (Windows)
services.msc  # Look for MongoDB Server

# Or check connection string in .env files
# Make sure MONGODB_URI is correct
```

### Issue: Port already in use

**Solution:**
```bash
# Windows - Find process using port
netstat -ano | findstr :3001

# Kill the process
taskkill /PID <PID> /F
```

---

## Stopping All Services

### Stop Node.js Services
Press `Ctrl+C` in each terminal

### Stop Kafka
```bash
docker-compose -f docker-compose.kafka.yml down
```

### Stop AI Agent
Press `Ctrl+C` in the AI Agent terminal

---

## Documentation References

- [LAB2_CHANGES_LOG.md](LAB2_CHANGES_LOG.md) - Complete changelog
- [MONGODB_MIGRATION_COMPLETE.md](MONGODB_MIGRATION_COMPLETE.md) - MongoDB migration details
- [KAFKA_INTEGRATION_COMPLETE.md](KAFKA_INTEGRATION_COMPLETE.md) - Kafka setup details

---

## Summary

You now have a fully functional **microservices architecture** with:
- ✅ 5 independent services
- ✅ MongoDB database (NoSQL)
- ✅ Kafka message queue (event-driven)
- ✅ Shared sessions (MongoDB)
- ✅ Encrypted passwords (bcrypt)

**Lab 2 Parts 1-3 Complete!** ✅
