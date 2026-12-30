const express = require('express');
const router = express.Router();
const MenuPageController = require('../controllers/menuPageController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, MenuPageController.getAllMenuPages);
router.get('/search', authMiddleware, MenuPageController.searchMenuPages);
router.get('/:id', authMiddleware, MenuPageController.getMenuPageById);
router.put('/:id', authMiddleware, MenuPageController.updateMenuPage);

module.exports = router;
