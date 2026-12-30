const express = require('express');
const router = express.Router();
const ConferenceController = require('../controllers/conferenceController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, ConferenceController.getAllConferences);
router.get('/search', authMiddleware, ConferenceController.searchConferences);
router.get('/:id', authMiddleware, ConferenceController.getConferenceById);

module.exports = router;
