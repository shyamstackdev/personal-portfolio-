const express = require('express');
const router = express.Router();
const { authenticateAdmin } = require('../middleware/auth');

const dashboardController = require('../controllers/dashboardController');
const blogController = require('../controllers/blogController');
const commentController = require('../controllers/commentController');
const serviceController = require('../controllers/serviceController');
const contactController = require('../controllers/contactController');
const settingsController = require('../controllers/settingsController');

// All routes in adminRouter require admin authentication
router.use(authenticateAdmin);

// Dashboard
router.get('/dashboard', dashboardController.getDashboardStats);

// Blogs
router.get('/blogs', blogController.getAdminBlogs);
router.get('/blogs/:id', blogController.getAdminBlogById);
router.post('/blogs', blogController.createBlog);
router.put('/blogs/:id', blogController.updateBlog);
router.delete('/blogs/:id', blogController.deleteBlog);
router.patch('/blogs/:id/status', blogController.changeBlogStatus);

// Comments
router.get('/comments', commentController.getAdminComments);
router.patch('/comments/:id/status', commentController.updateCommentStatus);
router.post('/comments/bulk-status', commentController.bulkUpdateStatus);
router.delete('/comments/:id', commentController.deleteComment);
router.post('/comments/bulk-delete', commentController.bulkDeleteComments);

// Services
router.get('/services', serviceController.getAdminServices);
router.get('/services/:id', serviceController.getServiceById);
router.post('/services', serviceController.createService);
router.put('/services/:id', serviceController.updateService);
router.delete('/services/:id', serviceController.deleteService);
router.patch('/services/:id/toggle', serviceController.toggleServiceStatus);

// Contact Messages
router.get('/messages', contactController.getAdminMessages);
router.get('/messages/:id', contactController.getMessageById);
router.patch('/messages/:id/read-status', contactController.toggleReadStatus);
router.delete('/messages/:id', contactController.deleteMessage);

// CMS & Settings
router.put('/settings', settingsController.updateSettings);
router.put('/homepage', settingsController.updateHomepageContent);

module.exports = router;
