// Traveler Service - Authentication Middleware

const authenticate = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
};

const authenticateTraveler = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  if (req.session.userType !== 'traveler') {
    return res.status(403).json({ error: 'Access denied. Travelers only.' });
  }
  next();
};

module.exports = {
  authenticate,
  authenticateTraveler
};
