const express = require('express');
const router = express.Router();
const ClonePastEventController = require('../controllers/clonePastEventController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, ClonePastEventController.getAll);
router.get('/search', authMiddleware, ClonePastEventController.search);
router.get('/:id', authMiddleware, ClonePastEventController.getByPcId);

module.exports = router;
