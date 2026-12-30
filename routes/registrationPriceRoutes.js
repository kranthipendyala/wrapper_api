const express = require('express');
const router = express.Router();
const RegistrationPriceController = require('../controllers/registrationPriceController');
const authMiddleware = require('../middleware/auth');

// Get all registration prices (supports ?pc_id=1&registration_type=speaker&q=search)
router.get('/', authMiddleware, RegistrationPriceController.getAll);

// Search registration prices
router.get('/search', authMiddleware, RegistrationPriceController.search);

// Get single registration price by ES doc ID
router.get('/:id', authMiddleware, RegistrationPriceController.getById);

// Create a new registration price
router.post('/', authMiddleware, RegistrationPriceController.create);

// Update registration price by ES doc ID
router.put('/:id', authMiddleware, RegistrationPriceController.update);

// Soft delete registration price by ES doc ID
router.delete('/:id', authMiddleware, RegistrationPriceController.delete);

module.exports = router;
