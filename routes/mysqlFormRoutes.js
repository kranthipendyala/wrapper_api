const express = require('express');
const router = express.Router();
const MysqlFormController = require('../controllers/mysqlFormController');
const authMiddleware = require('../middleware/auth');

// List all database tables
router.get('/tables', authMiddleware, MysqlFormController.listTables);

// Get form_submissions table schema and valid form types
router.get('/forms/columns', authMiddleware, MysqlFormController.getColumns);

// Get all form submissions (across all types)
router.get('/forms', authMiddleware, MysqlFormController.getAll);

// Submit a form (form_type from URL: contact, register, abstract, brochure, subscribers, signup, getintouch)
router.post('/forms/:formType', authMiddleware, MysqlFormController.submit);

// Get submissions by form type
router.get('/forms/:formType', authMiddleware, MysqlFormController.get);

module.exports = router;
