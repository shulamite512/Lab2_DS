# 🚀 QUICK MongoDB Migration - Lab 2

## ⚡ FASTEST WAY: Use MongoDB Atlas (5 minutes setup)

### Step 1: Create Free MongoDB Atlas Account
1. Go to: **https://www.mongodb.com/cloud/atlas/register**
2. Sign up (use Google/GitHub for faster signup)
3. Choose **FREE** M0 cluster
4. Click "Create Deployment"
5. Save the username/password shown (e.g., `admin` / `Auto-generated-password`)

### Step 2: Get Connection String
1. Click "Connect" button
2. Choose "Drivers"
3. Copy the connection string:
   ```
   mongodb+srv://admin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
4. Replace `<password>` with your actual password
5. Add database name at the end: `mongodb+srv://admin:YOUR_PASS@cluster0.xxxxx.mongodb.net/airbnb_clone?retryWrites=true&w=majority`

### Step 3: Update ALL Service .env Files

Update these 4 files:
- `services/traveler-service/.env`
- `services/owner-service/.env`
- `services/property-service/.env`
- `services/booking-service/.env`

Change this line in EACH file:
```env
MONGODB_URI=mongodb+srv://admin:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/airbnb_clone?retryWrites=true&w=majority
```

### Step 4: Install MongoDB Dependencies

Run this ONE command (installs for all services):
```bash
cd services/traveler-service && npm install mongoose@8.0.0 connect-mongo@5.1.0 && npm uninstall mysql2 && cd ../owner-service && npm install mongoose@8.0.0 connect-mongo@5.1.0 && npm uninstall mysql2 && cd ../property-service && npm install mongoose@8.0.0 && npm uninstall mysql2 && cd ../booking-service && npm install mongoose@8.0.0 connect-mongo@5.1.0 && npm uninstall mysql2 && cd ../..
```

OR run individually:
```bash
# Traveler Service
cd services/traveler-service
npm install mongoose connect-mongo
npm uninstall mysql2

# Owner Service
cd ../owner-service
npm install mongoose connect-mongo
npm uninstall mysql2

# Property Service
cd ../property-service
npm install mongoose
npm uninstall mysql2

# Booking Service
cd ../booking-service
npm install mongoose connect-mongo
npm uninstall mysql2

cd ../..
```

### Step 5: I've Already Created MongoDB Files!

✅ Already done for you:
- `services/traveler-service/models/User.js`
- `services/traveler-service/models/Property.js`
- `services/traveler-service/models/Booking.js`
- `services/traveler-service/server.js` (updated)

🔄 Now I need to update the route files to use Mongoose instead of raw SQL.

---

## What I'm Doing Next:

I'll create updated route files that use Mongoose models instead of SQL queries. This is the LAST step.

Example of what changes:

**BEFORE (MySQL/SQL):**
```javascript
const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
if (users.length === 0) return res.status(401).json({ error: 'Invalid credentials' });
const user = users[0];
```

**AFTER (MongoDB/Mongoose):**
```javascript
const User = require('../models/User');
const user = await User.findOne({ email });
if (!user) return res.status(401).json({ error: 'Invalid credentials' });
```

---

## ✅ CHECKLIST

- [ ] Create MongoDB Atlas account
- [ ] Get connection string
- [ ] Update .env files in all 4 services
- [ ] Run `npm install mongoose connect-mongo` in all services
- [ ] Wait for me to provide updated route files
- [ ] Test services

---

**Status:** Ready for you to setup MongoDB Atlas while I prepare the updated route files!

**Estimated Time:**
- MongoDB Atlas setup: 5 minutes
- npm install: 2 minutes
- Route file updates (by me): 10 minutes
- **Total: 17 minutes** ⚡
