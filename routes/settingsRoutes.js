const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const pageIntroductionController = require('../controllers/pageIntroductionController');
const { authenticateAdmin } = require('../middleware/auth');

// Public routes
router.get('/', settingsController.getPublicSettings);
router.get('/homepage', settingsController.getHomepageContent);
router.get('/now', settingsController.getNowContent);
router.get('/page-introductions', pageIntroductionController.getPageIntroductions);

// Admin routes
router.put('/admin', authenticateAdmin, settingsController.updateSettings);
router.put('/admin/homepage', authenticateAdmin, settingsController.updateHomepageContent);

module.exports = router;
