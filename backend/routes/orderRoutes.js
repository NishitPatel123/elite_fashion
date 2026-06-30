const express = require('express');
const router = express.Router();
const {
  createOrder,
  getPaymentConfig,
  verifyPayment,
  getMyOrders,
  getOrderById,
  downloadInvoice,
  createOrderQrCode,
  trackOrderPublic,
  submitUpiPayment
} = require('../controllers/orderController');
const { upiUpload } = require('../middleware/upload');
const { protect } = require('../middleware/auth');

router.post('/track', trackOrderPublic);
router.get('/payment-config', getPaymentConfig);

router.route('/')
  .get(protect, getMyOrders)
  .post(protect, createOrder);

router.post('/verify-payment', protect, verifyPayment);
router.post('/:id/upi', protect, upiUpload.single('screenshot'), submitUpiPayment);
router.post('/:id/qr', protect, createOrderQrCode);
router.get('/:id', protect, getOrderById);
router.get('/:id/invoice', protect, downloadInvoice);

module.exports = router;
