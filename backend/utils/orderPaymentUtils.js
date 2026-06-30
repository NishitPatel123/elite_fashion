const User = require('../models/User');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const MockDB = require('./mockDB');
const { sendOrderConfirmationEmail } = require('./email');
const { generateInvoicePDF } = require('./pdfGenerator');

const resolveOrderUserId = (order) => {
  if (!order?.user) return '';
  if (order.user._id) return String(order.user._id);
  return String(order.user);
};

const resolveOrderUserEmail = async (order, { useMock, fallbackEmail } = {}) => {
  if (fallbackEmail) return fallbackEmail;
  if (order?.user?.email) return order.user.email;

  const userId = resolveOrderUserId(order);
  if (!userId) return '';

  if (useMock) {
    const user = await MockDB.findById('users', userId);
    return user?.email || '';
  }

  const user = await User.findById(userId).select('email');
  return user?.email || '';
};

const buildEmailNotificationState = ({
  recipient = '',
  status,
  errorCode = '',
  errorMessage = '',
  attemptedAt = new Date()
}) => ({
  recipient,
  status,
  ...(errorCode ? { errorCode } : {}),
  ...(errorMessage ? { errorMessage } : {}),
  ...(status === 'sent' ? { sentAt: attemptedAt } : {}),
  lastAttemptAt: attemptedAt
});

const sendInvoiceEmailSafely = async (email, order) => {
  const attemptedAt = new Date();
  const recipient = String(email || '').trim();

  if (!recipient) {
    return buildEmailNotificationState({
      status: 'skipped',
      errorMessage: 'No recipient email address found for this order.',
      attemptedAt
    });
  }

  try {
    const pdfBuffer = await generateInvoicePDF(order);
    await sendOrderConfirmationEmail(recipient, order, pdfBuffer);
    return buildEmailNotificationState({
      recipient,
      status: 'sent',
      attemptedAt
    });
  } catch (error) {
    console.error('Failed to send order invoice email:', error);
    return buildEmailNotificationState({
      recipient,
      status: 'failed',
      errorCode: error?.code || 'EMAIL_DELIVERY_FAILED',
      errorMessage: error?.details
        ? `${error.message} ${error.details}`
        : (error?.message || 'Failed to send order invoice email.'),
      attemptedAt
    });
  }
};

const buildPaidPaymentResult = (order, paymentResult = {}) => ({
  ...(order.paymentResult || {}),
  ...paymentResult,
  status: paymentResult.status || 'paid',
  method:
    paymentResult.method ||
    order.paymentMethod ||
    order.paymentResult?.method ||
    'upi_manual',
  provider:
    paymentResult.provider ||
    order.paymentResult?.provider ||
    (
      String(paymentResult.method || order.paymentMethod || '').startsWith('razorpay')
        ? 'razorpay'
        : 'upi'
    )
});

const decrementLiveStock = async (items = []) => {
  for (const item of items) {
    const product = await Product.findById(item.product);
    if (!product) continue;

    product.stock = Math.max(0, Number(product.stock || 0) - Number(item.quantity || 0));
    await product.save();
  }
};

const decrementMockStock = async (items = []) => {
  for (const item of items) {
    const productId = item?.product?._id ? String(item.product._id) : String(item.product || '');
    if (!productId) continue;

    const product = await MockDB.findById('products', productId);
    if (!product) continue;

    await MockDB.findByIdAndUpdate('products', productId, {
      stock: Math.max(0, Number(product.stock || 0) - Number(item.quantity || 0))
    });
  }
};

const clearLiveCart = async (userId) => {
  if (!userId) return;

  await Cart.findOneAndUpdate(
    { user: userId },
    { items: [], totalAmount: 0 }
  );
};

const clearMockCart = async (userId) => {
  if (!userId) return;

  const carts = await MockDB.find('carts', { user: userId });
  for (const cart of carts) {
    await MockDB.findByIdAndUpdate('carts', cart._id, {
      items: [],
      totalAmount: 0
    });
  }
};

const confirmMockOrderPayment = async ({ order, paymentResult, userEmail }) => {
  const wasPaid = Boolean(order?.isPaid);
  const paidAt = order?.paidAt || new Date().toISOString();
  const updated = await MockDB.findByIdAndUpdate('orders', order._id, {
    isPaid: true,
    paidAt,
    orderStatus: order.orderStatus === 'pending' ? 'confirmed' : order.orderStatus,
    paymentMethod: order.paymentMethod || paymentResult.method || 'upi_manual',
    paymentResult: buildPaidPaymentResult(order, paymentResult)
  });

  if (!updated) {
    throw new Error('Order not found');
  }

  if (!wasPaid) {
    await decrementMockStock(updated.items);
    await clearMockCart(resolveOrderUserId(updated));

    const resolvedEmail = await resolveOrderUserEmail(updated, {
      useMock: true,
      fallbackEmail: userEmail
    });
    const emailNotification = await sendInvoiceEmailSafely(resolvedEmail, updated);
    const withEmailStatus = await MockDB.findByIdAndUpdate('orders', updated._id, {
      emailNotification
    });
    return { order: withEmailStatus || { ...updated, emailNotification }, newlyPaid: true };
  }

  return { order: updated, newlyPaid: false };
};

const confirmLiveOrderPayment = async ({ order, paymentResult, userEmail }) => {
  const wasPaid = Boolean(order?.isPaid);

  order.isPaid = true;
  order.paidAt = order.paidAt || new Date();
  order.orderStatus = order.orderStatus === 'pending' ? 'confirmed' : order.orderStatus;
  order.paymentMethod = order.paymentMethod || paymentResult.method || 'upi_manual';
  order.paymentResult = buildPaidPaymentResult(order, paymentResult);

  await order.save();

  if (!wasPaid) {
    await decrementLiveStock(order.items);
    await clearLiveCart(resolveOrderUserId(order));

    const resolvedEmail = await resolveOrderUserEmail(order, {
      useMock: false,
      fallbackEmail: userEmail
    });
    order.emailNotification = await sendInvoiceEmailSafely(resolvedEmail, order);
    await order.save();
  }

  return { order, newlyPaid: !wasPaid };
};

module.exports = {
  confirmLiveOrderPayment,
  confirmMockOrderPayment,
  sendInvoiceEmailSafely
};
