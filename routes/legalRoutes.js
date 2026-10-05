const express = require('express');
const router = express.Router();
const legalController = require('../controllers/legalController');

// Public route: GET /api/legal/:slug
router.get('/:slug', legalController.getLegalPage);

module.exports = router;
