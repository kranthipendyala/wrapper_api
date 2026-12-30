const express = require('express');
const router = express.Router();
const SpeakerInfoController = require('../controllers/speakerInfoController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, SpeakerInfoController.getAll);
router.get('/search', authMiddleware, SpeakerInfoController.search);
// Detail lookups (deeper paths than /:id, so they never shadow it)
router.get('/:id/by-slug/:slug', authMiddleware, SpeakerInfoController.getBySlug);
router.get('/:id/program/:year/:slug', authMiddleware, SpeakerInfoController.getProgramBySlug);
router.get('/:id', authMiddleware, SpeakerInfoController.getById);

module.exports = router;
