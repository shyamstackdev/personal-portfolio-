const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { analyticsLimiter } = require('../middleware/rateLimiter');

router.post('/events', analyticsLimiter, analyticsController.recordEvent);

module.exports = router;
