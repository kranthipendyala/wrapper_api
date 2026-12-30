const express = require('express');
const router = express.Router();
const CommitteeMemberController = require('../controllers/committeeMemberController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, CommitteeMemberController.getAll);
router.get('/search', authMiddleware, CommitteeMemberController.search);
router.get('/:id', authMiddleware, CommitteeMemberController.getById);

module.exports = router;
