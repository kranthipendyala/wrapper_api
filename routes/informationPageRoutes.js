const express = require('express');
const router = express.Router();
const InformationPageController = require('../controllers/informationPageController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, InformationPageController.getAllInformationPages);
router.get('/search', authMiddleware, InformationPageController.searchInformationPages);
router.get('/:id', authMiddleware, InformationPageController.getInformationPageById);
router.put('/:id', authMiddleware, InformationPageController.updateInformationPage);

module.exports = router;
