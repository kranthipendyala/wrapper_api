const express = require('express');
const router = express.Router();
const FormSubmissionController = require('../controllers/formSubmissionController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

// Get all submissions (supports ?type=register&pc_id=1&q=search)
router.get('/', authMiddleware, FormSubmissionController.getAll);

// Search submissions
router.get('/search', authMiddleware, FormSubmissionController.search);

// Get single submission by ES doc ID
router.get('/doc/:id', authMiddleware, FormSubmissionController.getById);

// Update submission by ES doc ID
router.put('/doc/:id', authMiddleware, FormSubmissionController.update);

// Soft delete submission by ES doc ID
router.delete('/doc/:id', authMiddleware, FormSubmissionController.delete);

// Submit abstract with file upload - public API
router.post('/abstract', upload.single('file'), FormSubmissionController.create);

// Submit form by type (contact, register, etc.) - public API
router.post('/:type', FormSubmissionController.create);

// Get submissions by type
router.get('/:type', authMiddleware, FormSubmissionController.getByType);

module.exports = router;
