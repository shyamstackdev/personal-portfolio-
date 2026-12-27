const express = require('express');
const router = express.Router();
const { authenticateAdmin } = require('../middleware/auth');

const dashboardController = require('../controllers/dashboardController');
const blogController = require('../controllers/blogController');
const commentController = require('../controllers/commentController');
const serviceController = require('../controllers/serviceController');
const contactController = require('../controllers/contactController');
const settingsController = require('../controllers/settingsController');
const projectController = require('../controllers/projectController');
const testimonialController = require('../controllers/testimonialController');
const albumController = require('../controllers/albumController');
const analyticsController = require('../controllers/analyticsController');
const aiAssistantController = require('../controllers/aiAssistantController');
const adminUserController = require('../controllers/adminUserController');
const legalController = require('../controllers/legalController');
const pageIntroductionController = require('../controllers/pageIntroductionController');

// All routes in adminRouter require admin authentication
router.use(authenticateAdmin);

// User management
router.get('/users/stats', adminUserController.getUserStats);
router.get('/users/export', adminUserController.exportUsers);
router.get('/users', adminUserController.listUsers);
router.get('/users/:id', adminUserController.getUser);
router.patch('/users/:id/status', adminUserController.updateUserStatus);
router.delete('/users/:id', adminUserController.deleteUser);

// Dashboard
router.get('/dashboard', dashboardController.getDashboardStats);
router.get('/analytics', analyticsController.getEventSummary);
router.get('/analytics/visitors', analyticsController.getVisitorSummary);

// AI behavior, knowledge retrieval, and instruction management
router.get('/ai', aiAssistantController.getAdminData);
router.get('/ai/documents/:id', aiAssistantController.getDocument);
router.put('/ai/configuration', aiAssistantController.saveConfiguration);
router.post('/ai/preview', aiAssistantController.preview);
router.post('/ai/documents', aiAssistantController.saveDocument);
router.put('/ai/documents/:id', aiAssistantController.saveDocument);
router.patch('/ai/documents/:id/status', aiAssistantController.toggleDocument);
router.delete('/ai/documents/:id', aiAssistantController.deleteDocument);
router.post('/ai/instructions', aiAssistantController.saveInstruction);
router.put('/ai/instructions/:id', aiAssistantController.saveInstruction);
router.patch('/ai/instructions/:id/status', aiAssistantController.toggleInstruction);
router.delete('/ai/instructions/:id', aiAssistantController.deleteInstruction);
router.get('/ai/instructions/:id/history', aiAssistantController.getInstructionHistory);

// Blogs
router.get('/blogs', blogController.getAdminBlogs);
router.get('/blogs/:id', blogController.getAdminBlogById);
router.post('/blogs', blogController.createBlog);
router.put('/blogs/:id', blogController.updateBlog);
router.delete('/blogs/:id', blogController.deleteBlog);
router.patch('/blogs/:id/pin', blogController.setBlogPinned);
router.patch('/blogs/:id/status', blogController.changeBlogStatus);

// Projects
router.get('/projects', projectController.getAdminProjects);
router.post('/projects', projectController.createProject);
router.put('/projects/:id', projectController.updateProject);
router.delete('/projects/:id', projectController.deleteProject);

// Testimonials
router.get('/testimonials', testimonialController.getAdminTestimonials);
router.post('/testimonials', testimonialController.createAdminTestimonial);
router.put('/testimonials/:id', testimonialController.updateAdminTestimonial);
router.patch('/testimonials/:id/status', testimonialController.updateTestimonialStatus);
router.delete('/testimonials/:id', testimonialController.deleteTestimonial);

// Album
router.get('/album', albumController.getAdminPhotos);
router.post('/album', albumController.createPhoto);
router.put('/album/:id', albumController.updatePhoto);
router.delete('/album/:id', albumController.deletePhoto);

// Comments
router.get('/comments', commentController.getAdminComments);
router.put('/comments/:id/reply', commentController.updateCommentReply);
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
router.post('/messages/:id/replies', contactController.createMessageReply);
router.put('/messages/:id/replies/:replyId', contactController.updateMessageReply);
router.delete('/messages/:id/replies/:replyId', contactController.deleteMessageReply);
router.patch('/messages/:id/read-status', contactController.toggleReadStatus);
router.delete('/messages/:id', contactController.deleteMessage);

// CMS & Settings
router.get('/page-introductions', pageIntroductionController.getPageIntroductions);
router.put('/page-introductions/:pageKey', pageIntroductionController.updatePageIntroduction);
router.put('/settings', settingsController.updateSettings);
router.put('/homepage', settingsController.updateHomepageContent);
router.put('/homepage/banner', settingsController.updateHomepageBanner);

// Legal Pages (Privacy Policy, Terms of Usage)
router.get('/legal', legalController.listLegalPages);
router.get('/legal/:slug', legalController.getLegalPageAdmin);
router.put('/legal/:slug', legalController.updateLegalPage);

module.exports = router;
