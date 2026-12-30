const express = require('express');
const router = express.Router();
const CdbmsFormController = require('../controllers/cdbmsFormController');
const authMiddleware = require('../middleware/auth');
const upload = require('../middleware/upload');

// Contact (getintuch)
router.post('/contact', authMiddleware, CdbmsFormController.submitContact);
router.get('/contact', authMiddleware, CdbmsFormController.getContacts);

// Registrations
router.post('/registrations', authMiddleware, CdbmsFormController.submitRegistration);
router.get('/registrations', authMiddleware, CdbmsFormController.getRegistrations);

// Abstracts (supports both JSON and multipart/form-data with file)
router.post('/abstracts', authMiddleware, upload.single('abstract_file'), CdbmsFormController.submitAbstract);
router.get('/abstracts', authMiddleware, CdbmsFormController.getAbstracts);

// Brochure
router.post('/brochure', authMiddleware, CdbmsFormController.submitBrochure);
router.get('/brochure', authMiddleware, CdbmsFormController.getBrochures);

// Subscribers
router.post('/subscribers', authMiddleware, CdbmsFormController.submitSubscriber);
router.get('/subscribers', authMiddleware, CdbmsFormController.getSubscribers);

// Signup for Updates
router.post('/signup-for-updates', authMiddleware, CdbmsFormController.submitSignup);
router.get('/signup-for-updates', authMiddleware, CdbmsFormController.getSignups);

// Generic Form Submissions
router.post('/form-submissions', authMiddleware, CdbmsFormController.submitFormGeneric);
router.get('/form-submissions', authMiddleware, CdbmsFormController.getFormSubmissions);

module.exports = router;
