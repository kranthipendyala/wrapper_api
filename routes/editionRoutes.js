const express = require('express');
const router = express.Router();
const EditionController = require('../controllers/editionController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, EditionController.getAllEditions);
router.get('/upcoming', authMiddleware, EditionController.getUpcomingEditions);
router.get('/search', authMiddleware, EditionController.searchEditions);
router.get('/:id', authMiddleware, EditionController.getEditionById);
router.put('/:id', authMiddleware, EditionController.updateEdition);

module.exports = router;
