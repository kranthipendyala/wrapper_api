const express = require('express');
const router = express.Router();
const ScientificSessionController = require('../controllers/scientificSessionController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, ScientificSessionController.getAll);
router.get('/search', authMiddleware, ScientificSessionController.search);
// Detail lookup (deeper path than /:id, so it never shadows it)
router.get('/:id/by-slug/:slug', authMiddleware, ScientificSessionController.getBySlug);
router.get('/:id', authMiddleware, ScientificSessionController.getById);

module.exports = router;
