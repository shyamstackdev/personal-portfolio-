const express = require('express');
const router = express.Router();
const testimonialController = require('../controllers/testimonialController');
const { testimonialLimiter } = require('../middleware/rateLimiter');

router.get('/', testimonialController.getApprovedTestimonials);
router.post('/', testimonialLimiter, testimonialController.submitTestimonial);

module.exports = router;
