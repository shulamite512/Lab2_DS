# QUICK START GUIDE - LAB 2 MICROSERVICES

## 🚀 START ALL SERVICES (One-Liner Commands)

### Option 1: Manual Start (Recommended for Development)

```bash
# Open 5 terminals and run one command in each:

# Terminal 1 - Traveler Service
cd services/traveler-service && npm install && npm start

# Terminal 2 - Owner Service  
cd services/owner-service && npm install && npm start

# Terminal 3 - Property Service
cd services/property-service && npm install && npm start

# Terminal 4 - Booking Service
cd services/booking-service && npm install && npm start

# Terminal 5 - AI Agent Service
cd services/ai-agent-service && pip install -r requirements.txt && python ai_agent.py
```

### Option 2: Test All Health Checks

```bash
echo "Testing all services..."
curl -s http://localhost:3001/health | jq
curl -s http://localhost:3002/health | jq
curl -s http://localhost:3003/health | jq  
curl -s http://localhost:3004/health | jq
curl -s http://localhost:8000/api/agent/health | jq
echo "✅ All services healthy!"
```

## 📡 SERVICE PORTS

| Service | Port | Health Check |
|---------|------|--------------|
| Traveler | 3001 | http://localhost:3001/health |
| Owner | 3002 | http://localhost:3002/health |
| Property | 3003 | http://localhost:3003/health |
| Booking | 3004 | http://localhost:3004/health |
| AI Agent | 8000 | http://localhost:8000/api/agent/health |

## 🧪 QUICK TESTS

### Test Traveler Signup
```bash
curl -X POST http://localhost:3001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Test","email":"test@test.com","password":"test123","user_type":"traveler"}'
```

### Test Owner Signup
```bash
curl -X POST http://localhost:3002/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Owner","email":"owner@test.com","password":"test123","user_type":"owner"}'
```

### Test Property Search
```bash
curl "http://localhost:3003/api/properties/search?location=NYC&guests=2"
```

## 🐛 TROUBLESHOOTING

### Kill All Service Ports
```bash
npx kill-port 3001 3002 3003 3004 8000
```

### Check MySQL Running
```bash
# XAMPP MySQL should be running on port 3306
mysql -u root -p
# Password: (empty - just press Enter)
```

## 📊 NEXT STEPS

1. ✅ All services running? → Continue to Phase 2 (Kafka)
2. ❌ Services failing? → Check LAB2_CHANGES_LOG.md for troubleshooting

---

**Created:** 2025-11-10
**Lab 2 Progress:** 40% complete
