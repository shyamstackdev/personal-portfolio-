const express = require('express');
const router = express.Router();
const blogController = require('../controllers/blogController');
const viewCounterController = require('../controllers/viewCounterController');
const { authenticateAdmin } = require('../middleware/auth');
const { viewCounterLimiter } = require('../middleware/rateLimiter');

// Public routes
router.get('/', blogController.getPublishedBlogs);
router.get('/categories', blogController.getCategories);
router.get('/tags', blogController.getTags);
router.get('/slug/:slug', blogController.getBlogBySlug);
router.post('/admin/categories', authenticateAdmin, blogController.createCategory);

// View Counter route (Anti-cheat duplicate view protected)
router.post('/:id/view', viewCounterLimiter, viewCounterController.incrementBlogView);
router.post('/slug/:id/view', viewCounterLimiter, viewCounterController.incrementBlogView);

// Blog Comments routes (Public)
const commentController = require('../controllers/commentController');
const { commentLimiter } = require('../middleware/rateLimiter');
router.get('/:id/comments', commentController.getBlogComments);
router.post('/:id/comments', commentLimiter, commentController.submitComment);

// Admin protected routes
router.get('/admin/all', authenticateAdmin, blogController.getAdminBlogs);
router.get('/admin/:id', authenticateAdmin, blogController.getAdminBlogById);
router.post('/admin', authenticateAdmin, blogController.createBlog);
router.put('/admin/:id', authenticateAdmin, blogController.updateBlog);
router.delete('/admin/:id', authenticateAdmin, blogController.deleteBlog);
router.patch('/admin/:id/pin', authenticateAdmin, blogController.setBlogPinned);
router.patch('/admin/:id/status', authenticateAdmin, blogController.changeBlogStatus);

module.exports = router;
