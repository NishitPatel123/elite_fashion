const mongoose = require('mongoose');

const returnRequestSchema = new mongoose.Schema(
  {
    requestNumber: { type: String, required: true, unique: true },
    orderNumber: { type: String, required: true, trim: true },
    requestType: {
      type: String,
      enum: ['return', 'size_exchange', 'color_exchange'],
      required: true
    },
    reason: {
      type: String,
      enum: ['wrong_size', 'wrong_color', 'damaged_item', 'quality_issue', 'changed_mind', 'other'],
      required: true
    },
    replacementPreference: { type: String, trim: true },
    details: { type: String, required: true, trim: true },
    conditionConfirmed: { type: Boolean, required: true, default: false },
    status: { type: String, default: 'submitted' },
    supportEmail: { type: String, required: true, trim: true },
    notificationSent: { type: Boolean, default: false }
  },
  { timestamps: true }
);

module.exports = mongoose.model('ReturnRequest', returnRequestSchema);
