const express = require('express');
const router = express.Router();
const { validateCoupon, getActiveCoupons } = require('../controllers/couponController');
const { protect } = require('../middleware/auth');

router.post('/validate', protect, validateCoupon);
router.get('/', getActiveCoupons);

module.exports = router;