const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');

// Hardcoded user for demo — replace with database lookup in production
const USERS = [
  { id: 1, username: process.env.WRAPPER_AUTH_USERNAME, password: process.env.WRAPPER_AUTH_PASSWORD }
];

const AuthController = {
  async login(req, res) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ success: false, message: 'Username and password are required.' });
      }

      const user = USERS.find(u => u.username === username && u.password === password);

      if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid username or password.' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username },
        jwtConfig.secret,
        { expiresIn: jwtConfig.expiresIn }
      );

      res.json({
        success: true,
        message: 'Login successful',
        token
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // Refresh token - exchange a valid token for a new one
  async refresh(req, res) {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'No token provided.' });
      }

      const token = authHeader.split(' ')[1];
      let decoded;

      try {
        decoded = jwt.verify(token, jwtConfig.secret);
      } catch (error) {
        // Allow refresh even if token just expired (within 30 days grace period)
        if (error.name === 'TokenExpiredError') {
          decoded = jwt.decode(token);
          const expiredAgo = (Date.now() / 1000) - decoded.exp;
          if (expiredAgo > 30 * 86400) {
            return res.status(401).json({ success: false, message: 'Token expired too long ago. Please login again.' });
          }
        } else {
          return res.status(401).json({ success: false, message: 'Invalid token.' });
        }
      }

      const newToken = jwt.sign(
        { id: decoded.id, username: decoded.username },
        jwtConfig.secret,
        { expiresIn: jwtConfig.expiresIn }
      );

      res.json({
        success: true,
        message: 'Token refreshed',
        token: newToken
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // Check token status
  async status(req, res) {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'No token provided.' });
      }

      const token = authHeader.split(' ')[1];
      let decoded;

      try {
        decoded = jwt.verify(token, jwtConfig.secret);
      } catch (error) {
        if (error.name === 'TokenExpiredError') {
          decoded = jwt.decode(token);
          const expiredAgo = Math.floor((Date.now() / 1000 - decoded.exp) / 86400);
          return res.json({
            success: false,
            valid: false,
            expired: true,
            expiredAt: new Date(decoded.exp * 1000).toISOString(),
            expiredDaysAgo: expiredAgo,
            canRefresh: expiredAgo <= 30,
            message: expiredAgo <= 30 ? 'Token expired but can be refreshed at POST /api/auth/refresh' : 'Token expired. Please login again.'
          });
        }
        return res.json({ success: false, valid: false, message: 'Invalid token.' });
      }

      const now = Math.floor(Date.now() / 1000);
      const daysLeft = Math.floor((decoded.exp - now) / 86400);

      res.json({
        success: true,
        valid: true,
        user: { id: decoded.id, username: decoded.username },
        expiresAt: new Date(decoded.exp * 1000).toISOString(),
        daysRemaining: daysLeft,
        needsRefresh: daysLeft < 30
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  }
};

module.exports = AuthController;
