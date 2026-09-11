const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticateAdmin } = require('../middleware/auth');

router.get('/', authenticateAdmin, dashboardController.getDashboardStats);

module.exports = router;
