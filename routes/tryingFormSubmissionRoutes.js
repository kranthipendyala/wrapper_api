const express = require('express');
const router = express.Router();
const TryingFormSubmissionController = require('../controllers/tryingFormSubmissionController');
const authMiddleware = require('../middleware/auth');

// Get all submissions (supports ?type=register&pc_id=1&q=search)
router.get('/', authMiddleware, TryingFormSubmissionController.getAll);

// Search submissions
router.get('/search', authMiddleware, TryingFormSubmissionController.search);

// Get single submission by ES doc ID
router.get('/doc/:id', authMiddleware, TryingFormSubmissionController.getById);

// Update submission by ES doc ID
router.put('/doc/:id', authMiddleware, TryingFormSubmissionController.update);

// Soft delete submission by ES doc ID
router.delete('/doc/:id', authMiddleware, TryingFormSubmissionController.delete);

// Submit form by type (contact, register, abstract, etc.) - public API
router.post('/:type', TryingFormSubmissionController.create);

// Get submissions by type
router.get('/:type', authMiddleware, TryingFormSubmissionController.getByType);

module.exports = router;
