# Traveler Service

**Microservice for Airbnb Clone - Lab 2**

## 📋 Description
This service handles all traveler-related functionality including authentication, profile management, favorites, and booking history.

## 🎯 Lab 2 Requirements
- ✅ **Part 1 (Docker):** Will be containerized with Dockerfile
- ✅ **Part 2 (Kafka):** Will consume booking status updates from Kafka
- ✅ **Part 3 (MongoDB):** Will use MongoDB with encrypted passwords and session storage
- ✅ **Part 5 (JMeter):** Login endpoint will be performance tested

## 🚀 Port
**3001**

## 📡 API Endpoints

### Authentication
- `POST /api/auth/signup` - Register new traveler
- `POST /api/auth/login` - Login traveler
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current authenticated user

### Profile Management
- `GET /api/traveler/profile` - Get traveler profile
- `PUT /api/traveler/profile` - Update traveler profile

### Favorites
- `GET /api/traveler/favorites` - Get favorited properties
- `POST /api/traveler/favorites/:propertyId` - Add property to favorites
- `DELETE /api/traveler/favorites/:propertyId` - Remove property from favorites

### Booking History
- `GET /api/traveler/history` - Get past bookings

### Health Check
- `GET /health` - Service health status

## 🔧 Setup & Run

### 1. Install Dependencies
```bash
cd services/traveler-service
npm install
```

### 2. Configure Environment
Copy `.env` file and update values if needed:
```bash
PORT=3001
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=airbnb_clone
SESSION_SECRET=supersecretkey
```

### 3. Start Service
```bash
npm start
```

Or with auto-reload:
```bash
npm run dev
```

### 4. Test Service
```bash
curl http://localhost:3001/health
```

Expected response:
```json
{
  "status": "OK",
  "service": "traveler-service",
  "port": 3001,
  "timestamp": "2025-11-10T..."
}
```

## 🧪 Testing Endpoints

### Signup
```bash
curl -X POST http://localhost:3001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "test123",
    "user_type": "traveler",
    "location": "New York"
  }'
```

### Login
```bash
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "test123"
  }'
```

### Get Profile (requires authentication)
```bash
curl http://localhost:3001/api/traveler/profile \
  -H "Cookie: connect.sid=<session-cookie>"
```

## 📦 Dependencies
- `express` - Web framework
- `express-session` - Session management
- `cors` - Cross-origin resource sharing
- `bcryptjs` - Password hashing (Lab 2 Part 3)
- `mysql2` - MySQL database (will migrate to MongoDB)
- `dotenv` - Environment variables
- `kafkajs` - Kafka client (for Phase 2)

## 🔄 Migration Notes

### Current (Lab 1)
- Using MySQL database
- Sessions in memory

### Target (Lab 2)
- **Phase 1.2:** Migrate to MongoDB with Mongoose
- **Phase 2:** Add Kafka consumer for booking status updates
- **Phase 3:** Use connect-mongo for session storage
- **Phase 4:** Dockerize with Dockerfile
- **Phase 5:** Deploy to Kubernetes

## 🏗️ Architecture

```
Frontend (React)
    ↓
Traveler Service (Port 3001)
    ↓
MySQL (Currently) → MongoDB (Phase 1.2)
    ↓
Kafka Consumer (Phase 2) ← booking-status-update topic
```

## 📝 File Structure
```
traveler-service/
├── server.js                     # Express server entry point
├── package.json                  # Dependencies
├── .env                          # Configuration
├── routes/
│   ├── auth.js                  # Authentication routes
│   └── traveler.js              # Traveler-specific routes
├── middleware/
│   └── authMiddleware.js        # Authentication checks
└── README.md                    # This file
```

## 🔐 Security Notes
- Passwords are hashed using bcrypt with 10 salt rounds
- Sessions use httpOnly cookies
- CORS configured for frontend origins only
- Authentication required for all traveler routes

## 🐛 Troubleshooting

### Port already in use
```bash
# Kill process on port 3001
npx kill-port 3001
```

### Database connection failed
```bash
# Ensure XAMPP MySQL is running
# Check credentials in .env file
```

### CORS errors
```bash
# Add frontend URL to ALLOW_ALL_CORS in .env
ALLOW_ALL_CORS=true
```

## 📞 Contact
For issues related to this service, check the main project README or Lab 2 documentation.

---

**Last Updated:** November 10, 2025
**Version:** 1.0.0
**Lab:** 2 - Microservices Architecture
