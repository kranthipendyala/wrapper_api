const express = require('express');
const router = express.Router();
const ScientificSessionController = require('../controllers/scientificSessionController');

// Unauthenticated, edge-cacheable read surface for PUBLIC conference content.
//
// Mounted at /api/public/scientific-sessions with the publicReadCache middleware
// and NO authMiddleware. The token-free path is the point: while the frontend
// sends an Authorization header the shared CDN treats every response as private
// and won't cache it (and the auth auto-refresh adds per-token X-New-Token
// headers). With no auth, responses are identical for every caller, so the edge
// can serve bot traffic without ever reaching Elasticsearch.
//
// Same controllers as the authed routes — this exposes nothing new, the data is
// already rendered publicly on the conference sites. Only the per-conference
// read shapes the frontends use are exposed; getAll and search stay auth-only.
//
// Deeper paths first so /:id never shadows them.
router.get('/:id/by-slug/:slug', ScientificSessionController.getBySlug);
router.get('/:id', ScientificSessionController.getById);

module.exports = router;
