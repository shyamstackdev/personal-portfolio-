const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');
const { authenticateAdmin } = require('../middleware/auth');
const { commentLimiter } = require('../middleware/rateLimiter');

// Public routes
router.get('/blogs/:id/comments', commentController.getBlogComments);
router.post('/blogs/:id/comments', commentLimiter, commentController.submitComment);

// Admin protected routes
router.get('/admin', authenticateAdmin, commentController.getAdminComments);
router.patch('/admin/:id/status', authenticateAdmin, commentController.updateCommentStatus);
router.post('/admin/bulk-status', authenticateAdmin, commentController.bulkUpdateStatus);
router.delete('/admin/:id', authenticateAdmin, commentController.deleteComment);
router.post('/admin/bulk-delete', authenticateAdmin, commentController.bulkDeleteComments);

module.exports = router;
