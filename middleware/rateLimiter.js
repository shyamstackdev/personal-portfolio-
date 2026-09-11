const rateLimit = require('express-rate-limit');

// Strict rate limiter for Admin Login to prevent brute force
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 attempts per IP per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again after 15 minutes.'
  }
});

// Rate limiter for blog view counting to prevent rapid spamming
const viewCounterLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // max 30 view requests per minute per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many view requests.'
  }
});

// Rate limiter for comment submission
const commentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // 10 comments per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many comment submissions. Please wait a few minutes.'
  }
});

// Rate limiter for contact form
const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 messages per 15 minutes per IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many contact messages sent. Please wait a while before sending another.'
  }
});

module.exports = {
  loginLimiter,
  viewCounterLimiter,
  commentLimiter,
  contactLimiter
};
