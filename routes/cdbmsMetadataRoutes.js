const express = require('express');
const router = express.Router();
const CdbmsMetadataController = require('../controllers/cdbmsMetadataController');
const authMiddleware = require('../middleware/auth');

router.get('/', authMiddleware, CdbmsMetadataController.getAllMetadata);
router.get('/:key', authMiddleware, CdbmsMetadataController.getMetadataByKey);

module.exports = router;
