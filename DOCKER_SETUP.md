# Docker Setup Guide - Lab 2 Part 4
## Containerization Complete

---

## Overview

All services have been containerized using Docker. The entire system can now run with a single `docker-compose up` command.

### What's Containerized:

✅ **5 Microservices:**
- Traveler Service (Node.js)
- Owner Service (Node.js)
- Property Service (Node.js)
- Booking Service (Node.js)
- AI Agent Service (Python)

✅ **Infrastructure:**
- MongoDB (Database)
- Kafka (Message Broker)
- Zookeeper (Kafka dependency)

---

## Quick Start

### Prerequisites:
- Docker Desktop installed
- Docker Compose v2.0+ installed
- At least 4GB RAM allocated to Docker

### Start Everything:

```bash
# From project root
docker-compose up -d
```

That's it! All services will start automatically.

### Check Status:

```bash
docker-compose ps
```

Expected output:
```
NAME                  STATUS              PORTS
airbnb-mongodb        Up (healthy)        0.0.0.0:27017->27017/tcp
airbnb-zookeeper      Up                  0.0.0.0:2181->2181/tcp
airbnb-kafka          Up (healthy)        0.0.0.0:9092->9092/tcp
airbnb-traveler       Up (healthy)        0.0.0.0:3001->3001/tcp
airbnb-owner          Up (healthy)        0.0.0.0:3002->3002/tcp
airbnb-property       Up (healthy)        0.0.0.0:3003->3003/tcp
airbnb-booking        Up (healthy)        0.0.0.0:3004->3004/tcp
airbnb-ai-agent       Up (healthy)        0.0.0.0:8000->8000/tcp
```

### View Logs:

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f traveler-service
docker-compose logs -f kafka
```

### Stop Everything:

```bash
docker-compose down
```

### Stop and Remove Volumes (Clean Slate):

```bash
docker-compose down -v
```

---

## Docker Files Created

### Dockerfiles:

1. **`services/traveler-service/Dockerfile`**
   - Base: `node:18-alpine`
   - Includes: Shared Kafka utilities
   - Health check: HTTP GET `/health`

2. **`services/owner-service/Dockerfile`**
   - Base: `node:18-alpine`
   - Includes: Shared Kafka utilities, uploads directory
   - Health check: HTTP GET `/health`

3. **`services/property-service/Dockerfile`**
   - Base: `node:18-alpine`
   - No Kafka utilities needed
   - Health check: HTTP GET `/health`

4. **`services/booking-service/Dockerfile`**
   - Base: `node:18-alpine`
   - Includes: Shared Kafka utilities
   - Health check: HTTP GET `/health`

5. **`services/ai-agent-service/Dockerfile`**
   - Base: `python:3.11-slim`
   - Includes: System dependencies for Python packages
   - Health check: HTTP GET `/health`

### Docker Compose Files:

1. **`docker-compose.yml`** - Main orchestration file
   - All 5 microservices
   - MongoDB
   - Kafka + Zookeeper
   - Networking
   - Volumes
   - Health checks
   - Dependencies

2. **`docker-compose.kafka.yml`** - Standalone Kafka (for development)
   - Just Kafka + Zookeeper
   - Used when running services locally without Docker

---

## Architecture

### Network:
All services run on a custom bridge network: `airbnb-network`

This allows services to communicate using container names:
- `mongodb:27017`
- `kafka:29092`
- `traveler-service:3001`
- etc.

### Volumes:

**Persistent Data:**
- `mongodb-data` - Database files
- `mongodb-config` - MongoDB configuration
- `kafka-data` - Kafka messages
- `zookeeper-data` - Zookeeper data
- `zookeeper-logs` - Zookeeper logs
- `owner-uploads` - Uploaded property images

**Why Volumes?**
- Data persists even when containers are stopped/recreated
- Can backup/restore data easily
- Better performance than bind mounts

### Health Checks:

Every service has a health check that runs every 30 seconds:
- **Success:** Container marked as healthy
- **Failure (3 retries):** Container marked as unhealthy

Health checks ensure:
- Services are ready before dependent services start
- Automatic restart if service becomes unhealthy

---

## Service Dependencies

```
┌─────────────┐
│   MongoDB   │◄────┬────┬────┬────┬────┐
└─────────────┘     │    │    │    │    │
                    │    │    │    │    │
┌─────────────┐     │    │    │    │    │
│  Zookeeper  │◄──┐ │    │    │    │    │
└─────────────┘   │ │    │    │    │    │
                  │ │    │    │    │    │
┌─────────────┐   │ │    │    │    │    │
│    Kafka    │◄──┘ │    │    │    │    │
└─────────────┘◄────┼────┼────┼────┘    │
                    │    │    │         │
              ┌─────┴──┐ │    │         │
              │Traveler│ │    │         │
              └────────┘ │    │         │
              ┌──────────┴┐   │         │
              │   Owner   │   │         │
              └───────────┘   │         │
              ┌───────────────┴┐        │
              │    Booking     │        │
              └────────────────┘        │
              ┌─────────────────────────┴┐
              │       Property           │
              └──────────────────────────┘
              ┌──────────────────────────┐
              │       AI Agent           │
              └──────────────────────────┘
```

**Startup Order:**
1. MongoDB (database)
2. Zookeeper (Kafka dependency)
3. Kafka (message broker)
4. All microservices (wait for MongoDB + Kafka to be healthy)

---

## Environment Variables

Set in `docker-compose.yml` for each service:

```yaml
environment:
  PORT: 3001
  MONGODB_URI: mongodb://mongodb:27017/airbnb_clone
  SESSION_SECRET: supersecretkey_production_change_this
  KAFKA_BROKER: kafka:29092
  NODE_ENV: production
```

**IMPORTANT:** In production, use Docker secrets or `.env` file for sensitive data.

---

## Building Images

### Build All Services:

```bash
docker-compose build
```

### Build Specific Service:

```bash
docker-compose build traveler-service
```

### Rebuild Without Cache:

```bash
docker-compose build --no-cache
```

### Build and Start:

```bash
docker-compose up --build -d
```

---

## Troubleshooting

### Issue 1: Services Not Starting

**Check logs:**
```bash
docker-compose logs
```

**Common causes:**
- Port already in use
- MongoDB not healthy
- Kafka not healthy

**Solution:**
```bash
# Stop conflicting services
docker-compose down

# Check ports
netstat -ano | findstr :3001
netstat -ano | findstr :27017

# Restart with fresh state
docker-compose up -d
```

### Issue 2: MongoDB Connection Failed

**Symptoms:**
```
❌ [Service] MongoDB connection failed
```

**Solution:**
```bash
# Check MongoDB is healthy
docker-compose ps mongodb

# View MongoDB logs
docker-compose logs mongodb

# Restart MongoDB
docker-compose restart mongodb
```

### Issue 3: Kafka Not Ready

**Symptoms:**
```
⚠️ Kafka connection failed
```

**Solution:**
```bash
# Wait for Kafka to be healthy (can take 30-60 seconds)
docker-compose ps kafka

# Check Kafka logs
docker-compose logs kafka

# Look for: "Kafka Server started"
```

### Issue 4: Container Keeps Restarting

**Check health:**
```bash
docker inspect airbnb-traveler | grep -A 10 Health
```

**View exit code:**
```bash
docker-compose ps
# Look for "Exit X" status
```

**Common fixes:**
- Check environment variables
- Ensure dependencies are healthy
- Review application logs

### Issue 5: Out of Disk Space

**Check Docker disk usage:**
```bash
docker system df
```

**Clean up:**
```bash
# Remove unused containers
docker container prune

# Remove unused images
docker image prune -a

# Remove unused volumes
docker volume prune

# Remove everything unused
docker system prune -a --volumes
```

---

## Production Considerations

### 1. Security:

**DO NOT use these in production:**
```yaml
SESSION_SECRET: supersecretkey_production_change_this
```

**Instead:**
```bash
# Use Docker secrets or environment variables
docker secret create session_secret /path/to/secret/file
```

### 2. Resource Limits:

Add to each service in `docker-compose.yml`:
```yaml
deploy:
  resources:
    limits:
      cpus: '0.5'
      memory: 512M
    reservations:
      cpus: '0.25'
      memory: 256M
```

### 3. Logging:

Configure logging driver:
```yaml
logging:
  driver: "json-file"
  options:
    max-size: "10m"
    max-file: "3"
```

### 4. Restart Policy:

Already configured:
```yaml
restart: unless-stopped
```

### 5. Multi-Stage Builds:

For smaller images, use multi-stage builds:
```dockerfile
# Build stage
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

# Runtime stage
FROM node:18-alpine
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .
CMD ["npm", "start"]
```

---

## Docker Commands Cheat Sheet

### Container Management:
```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# Restart service
docker-compose restart traveler-service

# View running containers
docker-compose ps

# Stop and remove volumes
docker-compose down -v
```

### Logs:
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f kafka

# Last 100 lines
docker-compose logs --tail=100 traveler-service
```

### Execute Commands:
```bash
# Shell into container
docker-compose exec traveler-service sh

# Run command
docker-compose exec mongodb mongosh

# View MongoDB databases
docker-compose exec mongodb mongosh --eval "show dbs"
```

### Images:
```bash
# Build images
docker-compose build

# Pull latest images
docker-compose pull

# List images
docker images
```

### Scaling:
```bash
# Scale service to 3 replicas
docker-compose up -d --scale traveler-service=3

# Note: Requires load balancer for port mapping
```

---

## Testing Docker Setup

### 1. Start Services:
```bash
docker-compose up -d
```

### 2. Wait for Health Checks:
```bash
# Wait 60 seconds for all services to be healthy
sleep 60
docker-compose ps
```

### 3. Test Health Endpoints:
```bash
curl http://localhost:3001/health  # Traveler
curl http://localhost:3002/health  # Owner
curl http://localhost:3003/health  # Property
curl http://localhost:3004/health  # Booking
curl http://localhost:8000/health  # AI Agent
```

### 4. Test Kafka:
```bash
# List topics
docker-compose exec kafka kafka-topics --bootstrap-server localhost:9092 --list

# Should show:
# booking-created
# booking-status-update
```

### 5. Test MongoDB:
```bash
# Connect to MongoDB
docker-compose exec mongodb mongosh

# Inside mongosh:
> show dbs
> use airbnb_clone
> show collections
```

---

## Benefits of Docker

### Development:
- ✅ **Consistent Environment** - Same on all machines
- ✅ **Easy Onboarding** - New developers: `docker-compose up`
- ✅ **Isolation** - No conflicts with local installations
- ✅ **Fast Setup** - Minutes instead of hours

### Production:
- ✅ **Portability** - Runs anywhere Docker runs
- ✅ **Scalability** - Easy to scale services
- ✅ **Reliability** - Automatic restarts, health checks
- ✅ **Rollback** - Easy to revert to previous version

---

## Next Steps

With Docker containerization complete, you can now:

1. ✅ **Deploy to Kubernetes** (Lab 2 Part 5)
   - Convert docker-compose to K8s manifests
   - Deploy to Minikube/EKS

2. ✅ **Push to Registry**
   - Tag images
   - Push to Docker Hub or ECR
   - Pull in production

3. ✅ **CI/CD Pipeline**
   - Build images automatically
   - Run tests in containers
   - Deploy to staging/production

---

## Lab 2 Part 4 Requirements ✅

- ✅ **Dockerfiles Created** - All 5 services containerized
- ✅ **Docker Compose** - Single command to start entire stack
- ✅ **Health Checks** - Automatic health monitoring
- ✅ **Networking** - Custom network for service communication
- ✅ **Volumes** - Persistent data storage
- ✅ **Dependencies** - Proper startup order
- ✅ **Documentation** - Complete setup and troubleshooting guide

---

**Status:** Lab 2 Part 4 COMPLETE ✅
**Next:** Kubernetes Deployment (Part 5)
**Last Updated:** November 18, 2025
