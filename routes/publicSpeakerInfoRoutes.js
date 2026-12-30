const express = require('express');
const router = express.Router();
const SpeakerInfoController = require('../controllers/speakerInfoController');

// Unauthenticated, edge-cacheable read surface for PUBLIC conference content.
// See routes/publicScientificSessionRoutes.js for the full rationale — token-free
// so Vercel's shared edge can actually cache bot traffic before it reaches ES.
// Same controllers as the authed routes; only the per-conference read shapes the
// frontends use are exposed (getAll and search stay auth-only).
//
// Deeper paths first so /:id never shadows them.
router.get('/:id/by-slug/:slug', SpeakerInfoController.getBySlug);
router.get('/:id/program/:year/:slug', SpeakerInfoController.getProgramBySlug);
router.get('/:id', SpeakerInfoController.getById);

module.exports = router;
