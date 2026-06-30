const express = require('express');
const router = express.Router();
const { adminForgotPassword, adminResetPassword } = require('../controllers/adminAuthController');

router.post('/forgot-password', adminForgotPassword);
router.post('/reset-password/:token', adminResetPassword);

module.exports = router;
