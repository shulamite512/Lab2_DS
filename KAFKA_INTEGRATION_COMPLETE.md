# Kafka Integration - Complete Guide
## Lab 2 Part 2: Event-Driven Architecture

---

## What is Kafka and Why Use It?

**Apache Kafka** is a distributed event streaming platform used for:
- **Asynchronous Communication**: Services don't need to wait for each other
- **Decoupling**: Services are independent and can be deployed separately
- **Event Streaming**: Real-time data processing and notifications
- **Scalability**: Handle high throughput with distributed architecture

### In Our Airbnb Clone:

**Event Flow:**
```
Traveler creates booking → Booking Service publishes "booking-created" event
                        ↓
                    Kafka Broker
                        ↓
                Owner Service consumes event → Owner sees notification
```

**Status Update Flow:**
```
Owner accepts/cancels booking → Owner Service publishes "booking-status-update" event
                              ↓
                          Kafka Broker
                              ↓
                    Traveler Service consumes event → Traveler sees updated status
```

---

## Architecture Overview

### Kafka Topics:
1. **`booking-created`** - Published by Booking Service when traveler creates booking
2. **`booking-status-update`** - Published by Owner Service when owner accepts/cancels

### Services and Roles:

| Service | Producer (Publishes) | Consumer (Listens) |
|---------|---------------------|-------------------|
| **Booking Service** | `booking-created` | - |
| **Owner Service** | `booking-status-update` | `booking-created` |
| **Traveler Service** | - | `booking-status-update` |

### Consumer Groups:
- **`owner-service-group`** - Owner Service consumers
- **`traveler-service-group`** - Traveler Service consumers

---

## Setup Instructions

### Step 1: Install Shared Kafka Dependencies

**IMPORTANT:** Before starting services, install kafkajs in the shared directory:

```bash
# From project root directory
cd services/shared
npm install kafkajs@2.2.4
cd ../..
```

This allows the shared Kafka utilities to access the kafkajs module.

### Step 2: Start Kafka + Zookeeper (Docker)

```bash
# From project root directory
docker-compose -f docker-compose.kafka.yml up -d

# Verify containers are running
docker ps

# Should see:
# - zookeeper (port 2181)
# - kafka (port 9092)
```

**Expected Output:**
```
✅ zookeeper - Running on port 2181
✅ kafka - Running on port 9092
```

### Step 3: Verify Kafka is Ready

```bash
# Check Kafka logs
docker logs kafka

# Should see: "Kafka Server started"
```

### Step 4: Start MongoDB (if not already running)

```bash
# Option 1: Local MongoDB (Windows Service - should be auto-running)
# Check: Services → MongoDB Server

# Option 2: MongoDB Atlas (Cloud)
# Make sure MONGODB_URI is set in all .env files
```

### Step 5: Start All Services

**Open 4 separate terminals:**

**Terminal 1 - Traveler Service:**
```bash
cd services/traveler-service
npm start
```
Expected output:
```
✅ [Traveler Service] Connected to MongoDB
✅ [Traveler Service] Kafka Consumer initialized
🚀 [Traveler Service] Server running on http://localhost:3001
📥 [Traveler Service] Kafka consumer ENABLED
🎧 [Kafka] Consumer is now listening for messages...
📥 [Kafka] Subscribed to topic: booking-status-update
```

**Terminal 2 - Owner Service:**
```bash
cd services/owner-service
npm start
```
Expected output:
```
✅ [Owner Service] Connected to MongoDB
✅ [Owner Service] Kafka Producer initialized
✅ [Owner Service] Kafka Consumer initialized
🚀 [Owner Service] Server running on http://localhost:3002
📤 [Owner Service] Kafka producer ENABLED
📥 [Owner Service] Kafka consumer ENABLED
🎧 [Kafka] Consumer is now listening for messages...
📥 [Kafka] Subscribed to topic: booking-created
```

**Terminal 3 - Property Service:**
```bash
cd services/property-service
npm start
```

**Terminal 4 - Booking Service:**
```bash
cd services/booking-service
npm start
```
Expected output:
```
✅ [Booking Service] Connected to MongoDB
✅ [Booking Service] Kafka Producer initialized
🚀 [Booking Service] Server running on http://localhost:3004
📤 [Booking Service] Kafka producer ENABLED
```

---

## Testing Kafka Integration

### Test 1: Booking Creation Event

**1. Create a booking (Traveler):**
```bash
curl -X POST http://localhost:3004/api/bookings \
  -H "Content-Type: application/json" \
  -H "Cookie: connect.sid=YOUR_SESSION_ID" \
  -d '{
    "property_id": "PROPERTY_ID",
    "start_date": "2025-02-01",
    "end_date": "2025-02-05",
    "number_of_guests": 2
  }'
```

**2. Check Booking Service terminal:**
```
📤 [Kafka] Published booking-created event: BOOKING_ID
```

**3. Check Owner Service terminal:**
```
📨 [Owner Service] Received booking-created event: {
  bookingId: 'BOOKING_ID',
  propertyId: 'PROPERTY_ID',
  travelerId: 'TRAVELER_ID',
  ...
}
```

### Test 2: Status Update Event

**1. Accept booking (Owner):**
```bash
curl -X PUT http://localhost:3002/api/bookings/BOOKING_ID/accept \
  -H "Cookie: connect.sid=OWNER_SESSION_ID"
```

**2. Check Owner Service terminal:**
```
📤 [Kafka] Published booking-status-update event: BOOKING_ID -> ACCEPTED
```

**3. Check Traveler Service terminal:**
```
📨 [Traveler Service] Received booking-status-update event: {
  bookingId: 'BOOKING_ID',
  status: 'ACCEPTED',
  ...
}
```

---

## Files Modified/Created

### New Files Created:

✅ **`docker-compose.kafka.yml`**
- Kafka + Zookeeper Docker setup
- Ports: Zookeeper (2181), Kafka (9092)

✅ **`services/shared/kafka/producer.js`**
- Shared Kafka producer utility
- Methods: `publishBookingCreated()`, `publishBookingStatusUpdate()`

✅ **`services/shared/kafka/consumer.js`**
- Shared Kafka consumer utility
- Methods: `onMessage()`, `startConsuming()`

### Modified Files:

✅ **`services/booking-service/server.js`**
- Kafka producer initialization
- Graceful shutdown handler

✅ **`services/booking-service/routes/booking.js`**
- Publishes `booking-created` event after creating booking

✅ **`services/owner-service/server.js`**
- Kafka producer + consumer initialization
- Consumes `booking-created` events
- Graceful shutdown handler

✅ **`services/owner-service/routes/booking.js`**
- Publishes `booking-status-update` event when accepting/canceling

✅ **`services/traveler-service/server.js`**
- Kafka consumer initialization
- Consumes `booking-status-update` events
- Graceful shutdown handler

### Package Dependencies Added:

All Node.js services now have:
```json
"kafkajs": "^2.2.4"
```

---

## Event Schemas

### Event: `booking-created`

**Topic:** `booking-created`
**Producer:** Booking Service
**Consumers:** Owner Service

**Payload:**
```json
{
  "bookingId": "ObjectId",
  "propertyId": "ObjectId",
  "travelerId": "ObjectId",
  "ownerId": "ObjectId",
  "startDate": "2025-02-01T00:00:00.000Z",
  "endDate": "2025-02-05T00:00:00.000Z",
  "totalPrice": 500,
  "numberOfGuests": 2,
  "status": "PENDING",
  "timestamp": "2025-01-18T10:30:00.000Z"
}
```

### Event: `booking-status-update`

**Topic:** `booking-status-update`
**Producer:** Owner Service
**Consumers:** Traveler Service

**Payload:**
```json
{
  "bookingId": "ObjectId",
  "status": "ACCEPTED" | "CANCELLED",
  "propertyId": "ObjectId",
  "travelerId": "ObjectId",
  "ownerId": "ObjectId",
  "timestamp": "2025-01-18T10:35:00.000Z"
}
```

---

## Environment Variables

Add to `.env` files (optional, defaults provided):

```env
# Kafka Configuration
KAFKA_BROKER=localhost:9092
```

---

## Troubleshooting

### Issue 1: Kafka Connection Failed

**Symptoms:**
```
⚠️ [Service] Kafka connection failed, continuing without Kafka
```

**Solutions:**
1. Check Kafka is running:
   ```bash
   docker ps | grep kafka
   ```

2. Restart Kafka:
   ```bash
   docker-compose -f docker-compose.kafka.yml down
   docker-compose -f docker-compose.kafka.yml up -d
   ```

3. Wait 30 seconds after starting Kafka before starting services

### Issue 2: No Events Received

**Symptoms:**
- Producer logs show event published
- Consumer doesn't log event received

**Solutions:**
1. Check consumer is subscribed to correct topic:
   ```
   📥 [Kafka] Subscribed to topic: booking-created
   ```

2. Check consumer group names are different for each service

3. Restart consumer service:
   ```bash
   # Stop service (Ctrl+C)
   npm start
   ```

### Issue 3: Docker Compose Not Found

**Symptoms:**
```
docker-compose: command not found
```

**Solutions:**
- Use `docker compose` (without hyphen) on newer Docker versions:
  ```bash
  docker compose -f docker-compose.kafka.yml up -d
  ```

### Issue 4: Port Already in Use

**Symptoms:**
```
Error: bind: address already in use
```

**Solutions:**
1. Check what's using port 9092:
   ```bash
   # Windows
   netstat -ano | findstr :9092

   # Kill process using the port
   taskkill /PID <PID> /F
   ```

2. Or change Kafka port in `docker-compose.kafka.yml`

---

## Kafka Commands (Debugging)

### List Topics:
```bash
docker exec -it kafka kafka-topics --bootstrap-server localhost:9092 --list
```

### Describe Topic:
```bash
docker exec -it kafka kafka-topics --bootstrap-server localhost:9092 \
  --describe --topic booking-created
```

### Consume Messages Manually:
```bash
# booking-created topic
docker exec -it kafka kafka-console-consumer \
  --bootstrap-server localhost:9092 \
  --topic booking-created \
  --from-beginning

# booking-status-update topic
docker exec -it kafka kafka-console-consumer \
  --bootstrap-server localhost:9092 \
  --topic booking-status-update \
  --from-beginning
```

### Delete Topic (Reset):
```bash
docker exec -it kafka kafka-topics --bootstrap-server localhost:9092 \
  --delete --topic booking-created
```

---

## Benefits of Kafka in Our System

### 1. **Asynchronous Processing**
- Booking creation doesn't wait for owner notification
- Faster response times for travelers

### 2. **Fault Tolerance**
- If Owner Service is down, events are stored in Kafka
- Owner Service will receive events when it comes back online

### 3. **Scalability**
- Can add multiple Owner Service instances
- Kafka distributes events across consumer group members

### 4. **Event History**
- All booking events are stored in Kafka (configurable retention)
- Can replay events for debugging or analytics

### 5. **Service Independence**
- Booking Service doesn't need to know about Owner Service
- Services can be deployed and scaled independently

---

## Lab 2 Part 2 Requirements ✅

- ✅ **Kafka Setup**: Docker Compose with Zookeeper + Kafka
- ✅ **Producer**: Booking Service publishes `booking-created` events
- ✅ **Producer**: Owner Service publishes `booking-status-update` events
- ✅ **Consumer**: Owner Service consumes `booking-created` events
- ✅ **Consumer**: Traveler Service consumes `booking-status-update` events
- ✅ **Event-Driven Architecture**: Services communicate via Kafka topics
- ✅ **Graceful Shutdown**: All services disconnect from Kafka properly
- ✅ **Error Handling**: Services continue working if Kafka is unavailable

---

## Next Steps

1. ✅ Start Kafka using Docker Compose
2. ✅ Start all microservices (Traveler, Owner, Property, Booking)
3. ✅ Test booking creation → Check Owner Service logs
4. ✅ Test booking acceptance → Check Traveler Service logs
5. 🔄 (Optional) Implement additional features:
   - Email notifications on booking events
   - Analytics/metrics from Kafka events
   - Real-time dashboard using SSE + Kafka

---

## Summary

You've successfully implemented **event-driven architecture** using Apache Kafka!

**Event Flow:**
```
Traveler → Booking Service → [booking-created] → Kafka → Owner Service
Owner → Owner Service → [booking-status-update] → Kafka → Traveler Service
```

All services are now **loosely coupled** and communicate asynchronously through Kafka events, making the system more scalable, resilient, and maintainable.

**Lab 2 Part 2 COMPLETE! ✅**
