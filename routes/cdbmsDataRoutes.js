const express = require('express');
const router = express.Router();
const CdbmsDataController = require('../controllers/cdbmsDataController');
const authMiddleware = require('../middleware/auth');

// Primary Conferences
router.get('/primary-conferences', authMiddleware, CdbmsDataController.getPrimaryConferences);
router.get('/primary-conferences/:id', authMiddleware, CdbmsDataController.getPrimaryConferenceById);

// Conferences (supports ?pc_id= query param)
router.get('/conferences', authMiddleware, CdbmsDataController.getConferences);
router.get('/conferences/:id', authMiddleware, CdbmsDataController.getConferenceById);

// Editions
router.get('/editions', authMiddleware, CdbmsDataController.getEditions);
router.get('/editions/:pc_id', authMiddleware, CdbmsDataController.getEditionsByPcId);

// Scientific Sessions (supports ?pc_id= query param)
router.get('/scientific-sessions', authMiddleware, CdbmsDataController.getScientificSessions);
router.get('/scientific-sessions/:id', authMiddleware, CdbmsDataController.getScientificSessionById);

// Committee Members
router.get('/committee-members', authMiddleware, CdbmsDataController.getCommitteeMembers);
router.get('/committee-members/:pc_id', authMiddleware, CdbmsDataController.getCommitteeMembersByPcId);

// Committee Program
router.get('/committee-program', authMiddleware, CdbmsDataController.getCommitteeProgram);
router.get('/committee-program/:pc_id', authMiddleware, CdbmsDataController.getCommitteeProgramByPcId);

// Past Events (supports ?pc_id= query param)
router.get('/past-events', authMiddleware, CdbmsDataController.getPastEvents);
router.get('/past-events/:id', authMiddleware, CdbmsDataController.getPastEventById);

// Information Pages
router.get('/information-pages', authMiddleware, CdbmsDataController.getInformationPages);
router.get('/information-pages/:pc_id', authMiddleware, CdbmsDataController.getInformationPagesByPcId);

// Menu Pages
router.get('/menu-pages', authMiddleware, CdbmsDataController.getMenuPages);
router.get('/menu-pages/:pc_id', authMiddleware, CdbmsDataController.getMenuPagesByPcId);

module.exports = router;
