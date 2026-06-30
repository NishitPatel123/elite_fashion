const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  name: { type: String, required: true },
  quantity: { type: Number, required: true },
  size: { type: String },
  color: { type: String },
  price: { type: Number, required: true },
  image: { type: String }
});

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orderNumber: { type: String, unique: true },
  items: [orderItemSchema],
  shippingAddress: {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    addressLine1: { type: String, required: true },
    addressLine2: { type: String },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true }
  },
  paymentMethod: { type: String, required: true },
  paymentResult: {
    razorpay_order_id: { type: String },
    razorpay_payment_id: { type: String },
    razorpay_signature: { type: String },
    razorpay_qr_id: { type: String },
    razorpay_qr_image_url: { type: String },
    upi_qr_image_url: { type: String },
    upi_payment_url: { type: String },
    upi_reference: { type: String },
    upi_screenshot: { type: String },
    status: { type: String },
    method: { type: String },
    provider: { type: String },
    qr_source: { type: String }
  },
  itemsPrice: { type: Number, required: true },
  shippingPrice: { type: Number, required: true, default: 0 },
  taxPrice: { type: Number, required: true, default: 0 },
  discount: { type: Number, default: 0 },
  totalPrice: { type: Number, required: true },
  couponUsed: { type: mongoose.Schema.Types.ObjectId, ref: 'Coupon' },
  isPaid: { type: Boolean, default: false },
  paidAt: { type: Date },
  emailNotification: {
    recipient: { type: String },
    status: { type: String, enum: ['sent', 'failed', 'skipped'] },
    errorCode: { type: String },
    errorMessage: { type: String },
    sentAt: { type: Date },
    lastAttemptAt: { type: Date }
  },
  orderStatus: {
    type: String,
    enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  },
  deliveredAt: { type: Date }
}, { timestamps: true });

orderSchema.pre('save', async function() {
  if (!this.orderNumber) {
    this.orderNumber = 'EF' + Date.now() + Math.floor(Math.random() * 1000);
  }
});

module.exports = mongoose.model('Order', orderSchema);
