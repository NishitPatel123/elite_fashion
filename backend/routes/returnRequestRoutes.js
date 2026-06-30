const express = require('express');
const router = express.Router();
const { submitReturnRequest } = require('../controllers/returnRequestController');

router.post('/request', submitReturnRequest);

module.exports = router;
