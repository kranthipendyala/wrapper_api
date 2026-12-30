const express = require('express');
const router = express.Router();
const CommitteeProgramController = require('../controllers/committeeProgramController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, CommitteeProgramController.getAll);
router.get('/search', authMiddleware, CommitteeProgramController.search);
router.get('/:id', authMiddleware, CommitteeProgramController.getById);

module.exports = router;
