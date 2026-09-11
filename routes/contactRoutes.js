const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const { authenticateAdmin } = require('../middleware/auth');
const { contactLimiter } = require('../middleware/rateLimiter');

// Public route
router.post('/', contactLimiter, contactController.submitContactMessage);

// Admin routes
router.get('/admin', authenticateAdmin, contactController.getAdminMessages);
router.get('/admin/:id', authenticateAdmin, contactController.getMessageById);
router.patch('/admin/:id/read-status', authenticateAdmin, contactController.toggleReadStatus);
router.delete('/admin/:id', authenticateAdmin, contactController.deleteMessage);

module.exports = router;
