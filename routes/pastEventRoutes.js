const express = require('express');
const router = express.Router();
const PastEventController = require('../controllers/pastEventController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, PastEventController.getAll);
router.get('/search', authMiddleware, PastEventController.search);
router.get('/:id', authMiddleware, PastEventController.getByPcId);

module.exports = router;
