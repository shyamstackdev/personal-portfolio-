const express = require('express');
const router = express.Router();
const { authenticateUser } = require('../middleware/userAuth');
const { aiChatLimiter } = require('../middleware/rateLimiter');
const conversationController = require('../controllers/conversationController');

// All conversation routes require user authentication
router.use(authenticateUser);

router.get('/', conversationController.listConversations);
router.post('/', conversationController.createConversation);
router.get('/:id', conversationController.getConversation);
router.patch('/:id', conversationController.updateConversation);
router.delete('/:id', conversationController.deleteConversation);
router.post('/:id/messages', aiChatLimiter, conversationController.sendMessage);
router.post('/:id/messages/stream', aiChatLimiter, conversationController.streamMessage);

module.exports = router;

