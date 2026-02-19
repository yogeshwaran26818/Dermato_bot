const { ClerkExpressWithAuth } = require('@clerk/clerk-sdk-node');

const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }
  
  const token = authHeader.substring(7);
  
  // Simple token validation - in production, verify with Clerk
  if (!token) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  
  // Mock user for now - replace with actual Clerk verification
  req.auth = { userId: 'user_' + Date.now() };
  next();
};

module.exports = { requireAuth };