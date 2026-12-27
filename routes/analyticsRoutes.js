const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const { analyticsLimiter, visitorAnalyticsLimiter } = require('../middleware/rateLimiter');

router.post('/visits', visitorAnalyticsLimiter, analyticsController.recordVisit);
router.post('/events', analyticsLimiter, analyticsController.recordEvent);

module.exports = router;
