const jwt = require('jsonwebtoken');
const { USER_JWT_SECRET } = require('../controllers/userAuthController');

function authenticateUser(req, res, next) {
  let token = null;

  if (req.cookies && req.cookies.user_token) {
    token = req.cookies.user_token;
  }
  if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required. Please sign in to access this resource.'
    });
  }

  try {
    const decoded = jwt.verify(token, USER_JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Session expired. Please sign in again.'
    });
  }
}

function optionalUser(req, res, next) {
  let token = null;
  if (req.cookies && req.cookies.user_token) token = req.cookies.user_token;
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) { next(); return; }
  try {
    req.user = jwt.verify(token, USER_JWT_SECRET);
  } catch {}
  next();
}

module.exports = { authenticateUser, optionalUser };
