const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { authenticateAdmin } = require('../middleware/auth');

// Public routes
router.get('/', settingsController.getPublicSettings);
router.get('/homepage', settingsController.getHomepageContent);

// Admin routes
router.put('/admin', authenticateAdmin, settingsController.updateSettings);
router.put('/admin/homepage', authenticateAdmin, settingsController.updateHomepageContent);

module.exports = router;
