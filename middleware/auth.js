const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, jwtConfig.secret);
    req.user = decoded;

    // Auto-refresh: if token expires within 30 days, send a new one in response header
    const now = Math.floor(Date.now() / 1000);
    const daysLeft = (decoded.exp - now) / 86400;
    if (daysLeft < 30) {
      const newToken = jwt.sign(
        { id: decoded.id, username: decoded.username },
        jwtConfig.secret,
        { expiresIn: jwtConfig.expiresIn }
      );
      res.setHeader('X-New-Token', newToken);
      res.setHeader('X-Token-Expires-In-Days', Math.floor(daysLeft));
    }

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired. Please login again at POST /api/auth/login',
        expired: true,
        expiredAt: error.expiredAt
      });
    }
    return res.status(401).json({ success: false, message: 'Invalid token.' });
  }
};

module.exports = authMiddleware;
