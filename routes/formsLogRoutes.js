const express = require('express');
const router = express.Router();
const FormsLogController = require('../controllers/formsLogController');
const authMiddleware = require('../middleware/auth');

// Get all logs (supports filters: submission_id, form_type, pc_id, conference_id, action, performed_by, q)
router.get('/', authMiddleware, FormsLogController.getAll);

// Search logs
router.get('/search', authMiddleware, FormsLogController.search);

// Get logs by submission ID
router.get('/submission/:submissionId', authMiddleware, FormsLogController.getBySubmissionId);

// Get single log entry by ES doc ID
router.get('/doc/:id', authMiddleware, FormsLogController.getById);

// Update log entry by ES doc ID
router.put('/doc/:id', authMiddleware, FormsLogController.update);

// Soft delete log entry by ES doc ID
router.delete('/doc/:id', authMiddleware, FormsLogController.delete);

// Create a new log entry
router.post('/', authMiddleware, FormsLogController.create);

module.exports = router;
