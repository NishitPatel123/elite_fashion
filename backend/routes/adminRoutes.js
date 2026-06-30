const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  getAllUsers,
  activateAllUsers,
  updateUserStatus,
  getAllOrders,
  updateOrderStatus,
  getPendingReviews,
  approveReview,
  deleteReview,
  createCoupon,
  getAllCoupons,
  updateCoupon,
  deleteCoupon,
  getSalesReport,
  getAuditLogs,
  uploadImages,
  exportProductsCsv,
  importProductsCsv,
  exportCouponsCsv,
  importCouponsCsv
} = require('../controllers/adminController');
const { getAllCategoriesAdmin } = require('../controllers/categoryController');
const { imageUpload, csvUpload } = require('../middleware/upload');
const { protect, admin } = require('../middleware/auth');

router.use(protect, admin);

router.get('/dashboard', getDashboardStats);
router.get('/users', getAllUsers);
router.put('/users/activate-all', activateAllUsers);
router.put('/users/:id', updateUserStatus);
router.get('/orders', getAllOrders);
router.put('/orders/:id/status', updateOrderStatus);
router.get('/reviews/pending', getPendingReviews);
router.put('/reviews/:id/approve', approveReview);
router.delete('/reviews/:id', deleteReview);
router.get('/coupons', getAllCoupons);
router.post('/coupons', createCoupon);
router.put('/coupons/:id', updateCoupon);
router.delete('/coupons/:id', deleteCoupon);
router.get('/sales-report', getSalesReport);
router.get('/categories', getAllCategoriesAdmin);
router.get('/audit-logs', getAuditLogs);
router.post('/uploads', imageUpload.array('images', 8), uploadImages);
router.get('/products/export', exportProductsCsv);
router.post('/products/import', csvUpload.single('file'), importProductsCsv);
router.get('/coupons/export', exportCouponsCsv);
router.post('/coupons/import', csvUpload.single('file'), importCouponsCsv);

module.exports = router;
