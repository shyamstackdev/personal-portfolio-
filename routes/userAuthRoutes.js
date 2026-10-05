const express = require('express');
const router = express.Router();
const userAuthController = require('../controllers/userAuthController');
const { authenticateUser } = require('../middleware/userAuth');
const { loginLimiter } = require('../middleware/rateLimiter');

router.post('/register', loginLimiter, userAuthController.register);
router.post('/login', loginLimiter, userAuthController.login);
router.post('/logout', userAuthController.logout);
router.get('/me', authenticateUser, userAuthController.getMe);
router.put('/profile', authenticateUser, userAuthController.updateProfile);

module.exports = router;
