const express = require('express');
const router = express.Router();
const IpAccessController = require('../controllers/ipAccessController');
const authMiddleware = require('../middleware/auth');

// STEP 1 — Submit form (name, email, phone) → validate domain → send OTP
router.post('/submit', IpAccessController.submitForm);

// STEP 2 — Validate OTP → store IP in cdbms_allowed_ip
router.post('/validate-otp', IpAccessController.validateOtp);

// Check if requesting IP is authorized
router.get('/status', IpAccessController.status);

// [JWT] List all entries in cdbms_allowed_ip (?active=true|false)
router.get('/list', authMiddleware, IpAccessController.list);

// [JWT] Update a record (name, phone, active) by ES doc ID
router.put('/:id', authMiddleware, IpAccessController.update);

// [JWT] Revoke an IP by ES doc ID
router.delete('/:id', authMiddleware, IpAccessController.revoke);

module.exports = router;
