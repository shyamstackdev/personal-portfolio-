const express = require('express');
const aiAssistantController = require('../controllers/aiAssistantController');
const { aiChatLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.get('/status', aiAssistantController.getPublicStatus);
router.post('/chat', aiChatLimiter, aiAssistantController.chat);

module.exports = router;
