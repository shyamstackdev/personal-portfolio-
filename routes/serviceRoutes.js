const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { authenticateAdmin } = require('../middleware/auth');

// Public route
router.get('/', serviceController.getActiveServices);

// Admin routes
router.get('/admin', authenticateAdmin, serviceController.getAdminServices);
router.get('/admin/:id', authenticateAdmin, serviceController.getServiceById);
router.post('/admin', authenticateAdmin, serviceController.createService);
router.put('/admin/:id', authenticateAdmin, serviceController.updateService);
router.delete('/admin/:id', authenticateAdmin, serviceController.deleteService);
router.patch('/admin/:id/toggle', authenticateAdmin, serviceController.toggleServiceStatus);

module.exports = router;
