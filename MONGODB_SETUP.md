# MongoDB Setup Guide - Lab 2

## Option 1: MongoDB Atlas (Cloud - RECOMMENDED, Fast Setup)

### Step 1: Create Free MongoDB Atlas Account
1. Go to https://www.mongodb.com/cloud/atlas/register
2. Sign up for free account
3. Create a **FREE M0 cluster** (512 MB)
4. Choose your nearest region (e.g., AWS - US East)

### Step 2: Setup Database Access
1. Click "Database Access" in left menu
2. Click "Add New Database User"
3. Username: `admin`
4. Password: Generate a secure password (save it!)
5. Database User Privileges: **Atlas admin**
6. Click "Add User"

### Step 3: Setup Network Access
1. Click "Network Access" in left menu
2. Click "Add IP Address"
3. Click "Allow Access from Anywhere" (for development)
4. Click "Confirm"

### Step 4: Get Connection String
1. Click "Database" in left menu
2. Click "Connect" on your cluster
3. Click "Connect your application"
4. Copy the connection string:
   ```
   mongodb+srv://admin:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
5. Replace `<password>` with your actual password
6. Add database name: `mongodb+srv://admin:<password>@cluster0.xxxxx.mongodb.net/airbnb_clone?retryWrites=true&w=majority`

### Step 5: Update .env Files
Update all service .env files with:
```
MONGODB_URI=mongodb+srv://admin:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/airbnb_clone?retryWrites=true&w=majority
```

---

## Option 2: Local MongoDB Installation (Windows)

### Download & Install
1. Download from: https://www.mongodb.com/try/download/community
2. Version: 7.0 (latest)
3. Run installer (default settings)
4. Install MongoDB Compass (GUI tool) - check the box

### Start MongoDB Service
```bash
# MongoDB runs as Windows service automatically
# Or start manually:
net start MongoDB
```

### Connection String (Local)
```
MONGODB_URI=mongodb://localhost:27017/airbnb_clone
```

---

## Verify Connection

### Using MongoDB Compass (GUI)
1. Open MongoDB Compass
2. Paste your connection string
3. Click "Connect"
4. Should see "airbnb_clone" database

### Using mongosh (CLI)
```bash
mongosh "mongodb+srv://admin:<password>@cluster0.xxxxx.mongodb.net/airbnb_clone"
```

---

## Next Steps

Once MongoDB is set up, I'll update all services to use MongoDB!

**Tell me which option you chose and provide your MongoDB connection string.**
