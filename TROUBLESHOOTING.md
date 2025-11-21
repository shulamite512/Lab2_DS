# Troubleshooting Guide

## Common Issues and Solutions

### Issue 1: "Cannot find module 'kafkajs'" ✅ FIXED

**Error Message:**
```
Error: Cannot find module 'kafkajs'
Require stack:
- C:\Users\Checkout\Desktop\DS\Lab1\services\shared\kafka\producer.js
- C:\Users\Checkout\Desktop\DS\Lab1\services\booking-service\server.js
```

**Cause:**
The shared Kafka utilities (`services/shared/kafka/producer.js` and `consumer.js`) are located outside the individual service directories. While kafkajs is installed in each service's `node_modules`, the shared utilities cannot access it because Node.js looks for modules relative to the file's location.

**Solution:**
Install kafkajs in the shared directory:

```bash
cd services/shared
npm install kafkajs@2.2.4
cd ../..
```

**Why this works:**
This creates a `node_modules` folder in `services/shared/` with kafkajs, allowing the Kafka utilities to import it.

---

### Issue 2: Kafka Connection Warnings

**Warning Messages:**
```
{"level":"ERROR","timestamp":"...","logger":"kafkajs","message":"There is no leader for this topic-partition as we are in the middle of a leadership election"}
{"level":"ERROR","timestamp":"...","logger":"kafkajs","message":"The group coordinator is not available"}
```

**Cause:**
When Kafka first starts or when topics are first created, there's a brief period where partition leaders are being elected.

**Solution:**
These are **normal warnings** during startup. They resolve themselves within 5-10 seconds. If they persist:

1. Check Kafka is running:
   ```bash
   docker ps | grep kafka
   ```

2. Restart Kafka:
   ```bash
   docker-compose -f docker-compose.kafka.yml down
   docker-compose -f docker-compose.kafka.yml up -d
   ```

3. Wait 30 seconds before starting services.

---

### Issue 3: MongoDB Connection Failed

**Error Message:**
```
❌ [Service Name] MongoDB connection failed: MongoServerError: ...
```

**Solution A: Local MongoDB (Windows)**
1. Check if MongoDB service is running:
   - Open Services (`services.msc`)
   - Look for "MongoDB Server"
   - Start if stopped

2. Verify connection string in `.env`:
   ```env
   MONGODB_URI=mongodb://localhost:27017/airbnb_clone
   ```

**Solution B: MongoDB Atlas (Cloud)**
1. Verify connection string in all service `.env` files:
   ```env
   MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/airbnb_clone
   ```

2. Check IP whitelist in MongoDB Atlas:
   - Go to Network Access
   - Add your IP or use `0.0.0.0/0` for testing

---

### Issue 4: Port Already in Use

**Error Message:**
```
Error: listen EADDRINUSE: address already in use :::3001
```

**Cause:**
Another process is using the port.

**Solution (Windows):**
```bash
# Find process using port 3001
netstat -ano | findstr :3001

# Kill the process (replace PID with actual process ID)
taskkill /PID <PID> /F
```

**Solution (Alternative):**
Change the port in the service's `.env` file:
```env
PORT=3005
```

---

### Issue 5: Mongoose Duplicate Index Warning

**Warning Message:**
```
[MONGOOSE] Warning: Duplicate schema index on {"email":1} found
```

**Cause:**
The User model has both `unique: true` in the schema and manual index creation.

**Impact:**
This is a **harmless warning**. The service works correctly.

**Solution (Optional):**
Remove `index: true` or `unique: true` from schema if you're creating indexes manually. But since it's just a warning, you can ignore it.

---

### Issue 6: Kafka Topics Not Created

**Symptoms:**
- Producer publishes but consumer doesn't receive messages
- No errors shown

**Solution:**
Kafka auto-creates topics by default. Verify topics exist:

```bash
# List all topics
docker exec -it kafka kafka-topics --bootstrap-server localhost:9092 --list

# Should show:
# booking-created
# booking-status-update
```

If topics don't exist, create them manually:
```bash
docker exec -it kafka kafka-topics --bootstrap-server localhost:9092 \
  --create --topic booking-created --partitions 1 --replication-factor 1

docker exec -it kafka kafka-topics --bootstrap-server localhost:9092 \
  --create --topic booking-status-update --partitions 1 --replication-factor 1
```

---

### Issue 7: Services Start But Crash Immediately

**Cause:**
Missing dependencies or environment variables.

**Solution:**
1. Check all dependencies are installed:
   ```bash
   cd services/traveler-service
   npm install
   ```

2. Verify `.env` file exists in each service with:
   ```env
   PORT=3001
   MONGODB_URI=mongodb://localhost:27017/airbnb_clone
   SESSION_SECRET=supersecretkey
   ```

3. Check for syntax errors:
   ```bash
   node server.js
   ```

---

### Issue 8: Docker Compose Not Found

**Error Message:**
```
docker-compose: command not found
```

**Solution:**
Use `docker compose` (without hyphen) on newer Docker versions:
```bash
docker compose -f docker-compose.kafka.yml up -d
```

Or install docker-compose separately:
```bash
# Windows: Download from GitHub releases
# https://github.com/docker/compose/releases
```

---

### Issue 9: Kafka Consumer Not Receiving Messages

**Symptoms:**
- Producer logs show event published
- Consumer doesn't log event received

**Debugging Steps:**

1. Check consumer is subscribed to correct topic:
   ```
   📥 [Kafka] Subscribed to topic: booking-created
   ```

2. Verify consumer group is different per service:
   - Owner Service: `owner-service-group`
   - Traveler Service: `traveler-service-group`

3. Check Kafka logs:
   ```bash
   docker logs kafka
   ```

4. Manually consume messages to verify they're in Kafka:
   ```bash
   docker exec -it kafka kafka-console-consumer \
     --bootstrap-server localhost:9092 \
     --topic booking-created \
     --from-beginning
   ```

5. Restart consumer service:
   ```bash
   # Stop service (Ctrl+C)
   npm start
   ```

---

### Issue 10: TimeoutNegativeWarning

**Warning Message:**
```
(node:1528) TimeoutNegativeWarning: -1763581971565 is a negative number.
Timeout duration was set to 1.
```

**Cause:**
This is a Node.js warning related to internal timing, not an error in your code.

**Impact:**
This is a **harmless warning** and doesn't affect functionality.

**Solution:**
You can ignore this warning. It's a known issue in some Node.js versions and doesn't impact the service.

---

## Quick Diagnostic Commands

**Check all services are running:**
```bash
# Health checks
curl http://localhost:3001/health  # Traveler
curl http://localhost:3002/health  # Owner
curl http://localhost:3003/health  # Property
curl http://localhost:3004/health  # Booking
curl http://localhost:8000/health  # AI Agent
```

**Check Docker containers:**
```bash
docker ps
# Should see: zookeeper, kafka
```

**Check MongoDB:**
```bash
# Connect to MongoDB shell
mongosh

# Use database
use airbnb_clone

# Show collections
show collections
```

**Check Kafka topics:**
```bash
docker exec -it kafka kafka-topics --bootstrap-server localhost:9092 --list
```

**View Kafka messages:**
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

---

## Getting Help

If you encounter an issue not listed here:

1. Check service logs for error messages
2. Verify all prerequisites are installed
3. Ensure all steps in [QUICK_START_GUIDE.md](QUICK_START_GUIDE.md) were followed
4. Review [KAFKA_INTEGRATION_COMPLETE.md](KAFKA_INTEGRATION_COMPLETE.md) for Kafka-specific issues
5. Review [MONGODB_MIGRATION_COMPLETE.md](MONGODB_MIGRATION_COMPLETE.md) for MongoDB issues

---

**Last Updated:** 2025-11-18
