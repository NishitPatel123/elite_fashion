const Order = require('../models/Order');
const Product = require('../models/Product');
const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');
const { loadEnv, isConfiguredValue } = require('../config/env');
const Razorpay = require('razorpay');
const QRCode = require('qrcode');
const crypto = require('crypto');
const { generateInvoicePDF } = require('../utils/pdfGenerator');
const {
  confirmLiveOrderPayment,
  confirmMockOrderPayment,
  sendInvoiceEmailSafely
} = require('../utils/orderPaymentUtils');

loadEnv();

const getTrimmedEnvValue = (key) => String(process.env[key] || '').trim();
const isTruthyFlag = (value) => String(value || '').trim().toLowerCase() === 'true';
const isFalsyFlag = (value) => String(value || '').trim().toLowerCase() === 'false';

const resolveRazorpayMode = (keyId) => {
  if (!keyId) return 'disabled';
  if (keyId.startsWith('rzp_test_')) return 'test';
  if (keyId.startsWith('rzp_live_')) return 'live';
  return 'unknown';
};

const shouldEnableRazorpayDemoMode = ({ razorpayEnabled }) => {
  if (razorpayEnabled) return false;
  if (isFalsyFlag(process.env.ENABLE_RAZORPAY_DEMO)) return false;
  if (isTruthyFlag(process.env.ENABLE_RAZORPAY_DEMO)) return true;
  return process.env.NODE_ENV !== 'production';
};

const createDemoRazorpayOrder = (order) => ({
  id: `demo_order_${String(order._id)}_${Date.now()}`,
  amount: Math.round(Number(order.totalPrice || 0) * 100),
  currency: 'INR'
});

const isDemoRazorpayPayload = ({ demo, razorpayOrderId, razorpayPaymentId }) =>
  demo === true ||
  String(razorpayOrderId || '').startsWith('demo_order_') ||
  String(razorpayPaymentId || '').startsWith('demo_pay_');

const getPaymentConfig = () => {
  const rawRazorpayKeyId = getTrimmedEnvValue('RAZORPAY_KEY_ID');
  const rawRazorpayKeySecret = getTrimmedEnvValue('RAZORPAY_KEY_SECRET');
  const rawUpiId = getTrimmedEnvValue('UPI_ID');
  const rawUpiName = getTrimmedEnvValue('UPI_NAME');

  const razorpayKeyId = isConfiguredValue(rawRazorpayKeyId) ? rawRazorpayKeyId : '';
  const razorpayKeySecret = isConfiguredValue(rawRazorpayKeySecret) ? rawRazorpayKeySecret : '';
  const upiId = isConfiguredValue(rawUpiId) ? rawUpiId : '';
  const upiName = isConfiguredValue(rawUpiName) ? rawUpiName : '';
  const razorpayEnabled = Boolean(razorpayKeyId && razorpayKeySecret);
  const razorpayDemoMode = shouldEnableRazorpayDemoMode({ razorpayEnabled });
  const hasRazorpayValues = Boolean(rawRazorpayKeyId || rawRazorpayKeySecret);
  const hasPlaceholderRazorpayCredentials = hasRazorpayValues && !razorpayEnabled;
  const razorpayMode = razorpayEnabled
    ? resolveRazorpayMode(razorpayKeyId)
    : (razorpayDemoMode ? 'demo' : (hasPlaceholderRazorpayCredentials ? 'placeholder' : 'disabled'));

  return {
    razorpayEnabled,
    razorpayDemoMode,
    razorpayKeyId,
    razorpayKeySecret,
    upiId,
    upiName,
    razorpayMode,
    razorpayTestMode: (razorpayEnabled && razorpayMode === 'test') || razorpayDemoMode,
    hasPlaceholderRazorpayCredentials
  };
};

const paymentConfig = getPaymentConfig();

let razorpay;
if (paymentConfig.razorpayEnabled) {
  razorpay = new Razorpay({
    key_id: paymentConfig.razorpayKeyId,
    key_secret: paymentConfig.razorpayKeySecret
  });
} else if (paymentConfig.razorpayDemoMode) {
  console.warn(
    'Razorpay credentials are missing or placeholders. Local Razorpay demo mode is enabled for development checkout testing.'
  );
} else if (paymentConfig.hasPlaceholderRazorpayCredentials) {
  console.warn(
    'Placeholder Razorpay credentials detected in backend/.env. Online checkout is disabled until you add valid test or live keys.'
  );
} else {
  console.warn('Razorpay credentials not found in environment variables. Payment features will be disabled.');
}

const getOrderControllerErrorPayload = (error, fallbackMessage = 'Something went wrong') => {
  const rawStatusCode = Number(error?.statusCode);
  const statusCode = Number.isInteger(rawStatusCode) && rawStatusCode >= 400 && rawStatusCode < 600
    ? rawStatusCode
    : 500;
  const providerMessage =
    error?.error?.description ||
    error?.error?.reason ||
    error?.message ||
    fallbackMessage;

  if (
    error?.error?.description === 'Authentication failed' &&
    (error?.error?.code === 'BAD_REQUEST_ERROR' || statusCode === 401)
  ) {
    return {
      statusCode: 502,
      message: 'Razorpay authentication failed. Update RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env with valid test or live keys, then restart the backend.'
    };
  }

  return {
    statusCode,
    message: providerMessage
  };
};

const buildPaymentResult = (method, overrides = {}) => {
  const normalized = method || 'cod';
  const provider = normalized.startsWith('razorpay')
    ? 'razorpay'
    : normalized === 'upi_manual'
      ? 'upi'
      : undefined;
  let status = 'pending';
  if (normalized === 'razorpay_checkout') status = 'created';
  if (normalized === 'upi_manual') status = 'pending_verification';
  return { status, method: normalized, provider, ...overrides };
};

const buildUpiPaymentLink = (order) => {
  if (!paymentConfig.upiId) {
    throw new Error('UPI ID is not configured on the server.');
  }

  const params = new URLSearchParams({
    pa: paymentConfig.upiId,
    pn: paymentConfig.upiName || 'Elite Fashion',
    am: Number(order.totalPrice || 0).toFixed(2),
    cu: 'INR',
    tn: `Elite Fashion Order ${order.orderNumber}`,
    tr: order.orderNumber
  });

  return `upi://pay?${params.toString()}`;
};

const generateFallbackUpiQr = async (order) => {
  const paymentUrl = buildUpiPaymentLink(order);
  const imageUrl = await QRCode.toDataURL(paymentUrl, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 512
  });

  return {
    qrCodeId: `upi-local-${order._id}`,
    imageUrl,
    paymentUrl,
    source: 'upi_local'
  };
};

const shouldSendInvoiceForMethod = (method) => method === 'cod';

const normalizeOrderToken = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

const normalizePhone = (value) => String(value || '').replace(/\D/g, '');

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildPublicOrder = (order) => ({
  orderNumber: order.orderNumber,
  orderStatus: order.orderStatus,
  createdAt: order.createdAt,
  paymentMethod: order.paymentMethod,
  paymentStatus: order.isPaid ? 'paid' : (order.paymentResult?.status || 'pending'),
  isPaid: order.isPaid,
  items: (order.items || []).map((item) => ({
    name: item.name,
    quantity: item.quantity,
    size: item.size,
    color: item.color,
    price: item.price,
    image: item.image
  })),
  totalPrice: order.totalPrice
});

const validateRequestedPaymentMethod = (paymentMethod) => {
  if (paymentMethod === 'razorpay_checkout') {
    return Boolean(razorpay || paymentConfig.razorpayDemoMode);
  }

  if (paymentMethod === 'razorpay_qr') {
    return Boolean(razorpay || paymentConfig.upiId);
  }

  return true;
};

const getUnsupportedPaymentMethodMessage = (paymentMethod) => {
  if (paymentMethod === 'razorpay_checkout') {
    if (paymentConfig.razorpayDemoMode) {
      return 'Razorpay checkout is available in local demo mode.';
    }

    if (paymentConfig.hasPlaceholderRazorpayCredentials) {
      return 'Razorpay checkout is disabled because backend/.env still contains placeholder API keys. Add valid test or live keys and restart the backend.';
    }

    return 'Razorpay checkout is not configured on the server. Please use UPI QR, UPI transfer, or Cash on Delivery.';
  }

  if (paymentMethod === 'razorpay_qr') {
    return 'UPI QR payment is not configured on the server. Add Razorpay credentials or a valid UPI_ID in backend/.env.';
  }

  return 'Selected payment method is not available right now.';
};

const findOrderByNumber = async (orderNumber) => {
  const raw = String(orderNumber || '').trim();
  if (!raw) return null;

  const upperRaw = raw.toUpperCase();
  const normalized = normalizeOrderToken(raw).toUpperCase();
  const candidates = new Set([raw, upperRaw, normalized]);

  if (normalized.startsWith('EF') && !upperRaw.includes('-')) {
    candidates.add(`EF-${normalized.slice(2)}`);
  }

  if (upperRaw.startsWith('EF-')) {
    candidates.add(`EF${upperRaw.slice(3)}`);
  }

  for (const candidate of candidates) {
    if (!candidate) continue;
    const order = await Order.findOne({
      orderNumber: new RegExp(`^${escapeRegex(candidate)}$`, 'i')
    }).populate('user', 'email phone');
    if (order) return order;
  }

  return null;
};

exports.createOrder = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const { items, shippingAddress, paymentMethod } = req.body;

      if (!items || items.length === 0) {
        return res.status(400).json({ message: 'No order items provided' });
      }

      if (!validateRequestedPaymentMethod(paymentMethod)) {
        return res.status(400).json({
          message: getUnsupportedPaymentMethodMessage(paymentMethod)
        });
      }

      const products = await MockDB.find('products');
      const productMap = new Map(products.map((product) => [product._id, product]));
      const orderItems = items.map((item) => {
        const product = productMap.get(item.product);
        return {
          product: item.product,
          name: product?.name || 'Product',
          quantity: item.quantity,
          size: item.size,
          color: item.color,
          price: product?.discountPrice || product?.price || 0,
          image: product?.images?.[0]
        };
      });

      const itemsPrice = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const taxPrice = itemsPrice * 0.18;
      const shippingPrice = itemsPrice > 1000 ? 0 : 50;
      const totalPrice = itemsPrice + taxPrice + shippingPrice;

      const wantsCheckout = paymentMethod === 'razorpay_checkout';
      const canUseRazorpay = wantsCheckout && (razorpay || paymentConfig.razorpayDemoMode);
      const resolvedPaymentMethod = paymentMethod || 'cod';
      const paymentResult = buildPaymentResult(resolvedPaymentMethod);
      const initialOrderStatus = resolvedPaymentMethod === 'cod' ? 'confirmed' : 'pending';

      const order = await MockDB.create('orders', {
        user: req.user._id,
        items: orderItems,
        shippingAddress,
        paymentMethod: resolvedPaymentMethod,
        paymentResult,
        itemsPrice,
        taxPrice,
        shippingPrice,
        discount: 0,
        totalPrice,
        isPaid: false,
        orderStatus: initialOrderStatus,
        orderNumber: `EF-${Date.now()}`
      });

      if (canUseRazorpay && wantsCheckout) {
        if (!razorpay && paymentConfig.razorpayDemoMode) {
          const demoOrder = createDemoRazorpayOrder(order);
          const updatedOrder = await MockDB.findByIdAndUpdate('orders', order._id, {
            paymentResult: {
              ...order.paymentResult,
              razorpay_order_id: demoOrder.id,
              status: 'created',
              method: 'razorpay_checkout',
              provider: 'razorpay'
            }
          });

          return res.status(201).json({
            order: updatedOrder,
            razorpayOrderId: demoOrder.id,
            razorpayKeyId: 'rzp_test_demo',
            razorpayDemoMode: true
          });
        }

        const razorpayOrder = await razorpay.orders.create({
          amount: Math.round(totalPrice * 100),
          currency: 'INR',
          receipt: order.orderNumber,
          notes: {
            orderId: order._id.toString()
          }
        });

        const updatedOrder = await MockDB.findByIdAndUpdate('orders', order._id, {
          paymentResult: {
            ...order.paymentResult,
            razorpay_order_id: razorpayOrder.id,
            status: 'created',
            method: 'razorpay_checkout',
            provider: 'razorpay'
          }
        });

        return res.status(201).json({
          order: updatedOrder,
          razorpayOrderId: razorpayOrder.id,
          razorpayKeyId: paymentConfig.razorpayKeyId
        });
      }

      if (shouldSendInvoiceForMethod(resolvedPaymentMethod)) {
        const emailNotification = await sendInvoiceEmailSafely(req.user.email, order);
        const updatedOrder = await MockDB.findByIdAndUpdate('orders', order._id, {
          emailNotification
        });
        return res.status(201).json({ order: updatedOrder || { ...order, emailNotification } });
      }
      return res.status(201).json({ order });
    }

    const { items, shippingAddress, paymentMethod, couponId } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'No order items provided' });
    }

    if (!validateRequestedPaymentMethod(paymentMethod)) {
      return res.status(400).json({
        message: getUnsupportedPaymentMethodMessage(paymentMethod)
      });
    }

    let itemsPrice = 0;
    const orderItems = [];

    for (const item of items) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${item.product}` });
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        price: product.discountPrice || product.price,
        image: product.images[0]
      });

      itemsPrice += (product.discountPrice || product.price) * item.quantity;
    }

    const taxPrice = itemsPrice * 0.18;
    const shippingPrice = itemsPrice > 1000 ? 0 : 50;
    let discount = 0;

    if (couponId) {
      const Coupon = require('../models/Coupon');
      const coupon = await Coupon.findById(couponId);
      if (coupon && coupon.isActive) {
        if (coupon.discountType === 'percentage') {
          discount = (itemsPrice * coupon.discountValue) / 100;
          if (coupon.maxDiscount && discount > coupon.maxDiscount) {
            discount = coupon.maxDiscount;
          }
        } else {
          discount = coupon.discountValue;
        }
      }
    }

    const totalPrice = itemsPrice + taxPrice + shippingPrice - discount;

      const wantsCheckout = paymentMethod === 'razorpay_checkout';
      const canUseRazorpay = wantsCheckout && (razorpay || paymentConfig.razorpayDemoMode);
    const resolvedPaymentMethod = paymentMethod || 'cod';
    const paymentResult = buildPaymentResult(resolvedPaymentMethod);
    const initialOrderStatus = resolvedPaymentMethod === 'cod' ? 'confirmed' : 'pending';

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod: resolvedPaymentMethod,
      paymentResult,
      itemsPrice,
      taxPrice,
      shippingPrice,
      discount,
      totalPrice,
      couponUsed: couponId,
      orderStatus: initialOrderStatus
    });

    if (canUseRazorpay && wantsCheckout) {
      if (!razorpay && paymentConfig.razorpayDemoMode) {
        const demoOrder = createDemoRazorpayOrder(order);
        order.paymentResult = buildPaymentResult('razorpay_checkout', {
          ...order.paymentResult,
          razorpay_order_id: demoOrder.id,
          status: 'created',
          provider: 'razorpay'
        });
        await order.save();

        return res.status(201).json({
          order,
          razorpayOrderId: demoOrder.id,
          razorpayKeyId: 'rzp_test_demo',
          razorpayDemoMode: true
        });
      }

      const razorpayOrder = await razorpay.orders.create({
        amount: Math.round(totalPrice * 100),
        currency: 'INR',
        receipt: order.orderNumber,
        notes: {
          orderId: order._id.toString()
        }
      });

      order.paymentResult = buildPaymentResult('razorpay_checkout', {
        ...order.paymentResult,
        razorpay_order_id: razorpayOrder.id,
        status: 'created',
        provider: 'razorpay'
      });
      await order.save();

      res.status(201).json({
        order,
        razorpayOrderId: razorpayOrder.id,
        razorpayKeyId: paymentConfig.razorpayKeyId
      });
    } else {
      if (shouldSendInvoiceForMethod(resolvedPaymentMethod)) {
        order.emailNotification = await sendInvoiceEmailSafely(req.user.email, order);
        await order.save();
      }
      res.status(201).json({ order });
    }
  } catch (error) {
    const { statusCode, message } = getOrderControllerErrorPayload(
      error,
      'Failed to create order'
    );
    res.status(statusCode).json({ message });
  }
};

exports.getPaymentConfig = async (req, res) => {
  const currentConfig = getPaymentConfig();

  res.json({
    razorpayEnabled: currentConfig.razorpayEnabled,
    razorpayDemoMode: currentConfig.razorpayDemoMode,
    razorpayKeyId: currentConfig.razorpayKeyId || null,
    upiId: currentConfig.upiId || null,
    upiName: currentConfig.upiName || null,
    razorpayMode: currentConfig.razorpayMode,
    razorpayTestMode: currentConfig.razorpayTestMode,
    hasPlaceholderRazorpayCredentials: currentConfig.hasPlaceholderRazorpayCredentials
  });
};

exports.verifyPayment = async (req, res) => {
  try {
    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      demo
    } = req.body;
    const isDemoVerification = paymentConfig.razorpayDemoMode && isDemoRazorpayPayload({
      demo,
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id
    });

    if (
      !orderId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      (!isDemoVerification && !razorpay_signature)
    ) {
      return res.status(400).json({ message: 'Missing payment verification details' });
    }

    if (isDemoVerification) {
      if (useMockDb()) {
        MockDB.ensureSeedData();
        const existing = await MockDB.findById('orders', orderId);

        if (!existing) {
          return res.status(404).json({ message: 'Order not found' });
        }

        const { order: updated } = await confirmMockOrderPayment({
          order: existing,
          paymentResult: {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature: razorpay_signature || 'demo_signature',
            method: 'razorpay_checkout',
            provider: 'razorpay'
          },
          userEmail: req.user.email
        });
        return res.json({ message: 'Demo payment verified successfully', order: updated });
      }

      const order = await Order.findById(orderId);
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      const { order: updated } = await confirmLiveOrderPayment({
        order,
        paymentResult: {
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature: razorpay_signature || 'demo_signature',
          method: 'razorpay_checkout',
          provider: 'razorpay'
        },
        userEmail: req.user.email
      });

      return res.json({ message: 'Demo payment verified successfully', order: updated });
    }

    if (!paymentConfig.razorpayKeySecret) {
      return res.status(500).json({ message: 'Razorpay secret is not configured' });
    }

    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', paymentConfig.razorpayKeySecret)
      .update(body.toString())
      .digest('hex');

    if (expectedSignature === razorpay_signature) {
      if (useMockDb()) {
        MockDB.ensureSeedData();
        const existing = await MockDB.findById('orders', orderId);

        if (!existing) {
          return res.status(404).json({ message: 'Order not found' });
        }

        const { order: updated } = await confirmMockOrderPayment({
          order: existing,
          paymentResult: {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature,
            method: 'razorpay_checkout',
            provider: 'razorpay'
          },
          userEmail: req.user.email
        });
        return res.json({ message: 'Payment verified successfully', order: updated });
      }

      const order = await Order.findById(orderId);

      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      const { order: updated } = await confirmLiveOrderPayment({
        order,
        paymentResult: {
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature,
          method: 'razorpay_checkout',
          provider: 'razorpay'
        },
        userEmail: req.user.email
      });

      res.json({ message: 'Payment verified successfully', order: updated });
    } else {
      res.status(400).json({ message: 'Payment verification failed' });
    }
  } catch (error) {
    const { statusCode, message } = getOrderControllerErrorPayload(
      error,
      'Failed to verify payment'
    );
    res.status(statusCode).json({ message });
  }
};

exports.submitUpiPayment = async (req, res) => {
  try {
    const normalizedUpiReference = String(req.body.upiReference || '').trim();

    if (!normalizedUpiReference) {
      return res.status(400).json({ message: 'UPI transaction or UTR number is required' });
    }

    const orderId = req.params.id;
    const host = `${req.protocol}://${req.get('host')}`;
    const screenshotUrl = req.file ? `${host}/uploads/payments/${req.file.filename}` : undefined;

    if (useMockDb()) {
      MockDB.ensureSeedData();
      const order = await MockDB.findById('orders', orderId);
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      if (order.user !== req.user._id && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Not authorized to access this order' });
      }

      const { order: updated } = await confirmMockOrderPayment({
        order,
        paymentResult: {
          upi_reference: normalizedUpiReference,
          upi_screenshot: screenshotUrl || order.paymentResult?.upi_screenshot,
          method: order.paymentMethod || 'upi_manual',
          provider:
            order.paymentResult?.provider ||
            (order.paymentMethod === 'razorpay_qr' ? 'razorpay' : 'upi')
        },
        userEmail: req.user.email
      });

      return res.json({ message: 'Payment confirmed successfully', order: updated });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to access this order' });
    }

    const { order: updated } = await confirmLiveOrderPayment({
      order,
      paymentResult: {
        upi_reference: normalizedUpiReference,
        upi_screenshot: screenshotUrl || order.paymentResult?.upi_screenshot,
        method: order.paymentMethod || 'upi_manual',
        provider:
          order.paymentResult?.provider ||
          (order.paymentMethod === 'razorpay_qr' ? 'razorpay' : 'upi')
      },
      userEmail: req.user.email
    });

    res.json({ message: 'Payment confirmed successfully', order: updated });
  } catch (error) {
    const { statusCode, message } = getOrderControllerErrorPayload(
      error,
      'Failed to confirm UPI payment'
    );
    res.status(statusCode).json({ message });
  }
};

exports.trackOrderPublic = async (req, res) => {
  try {
    const { orderNumber, email, phone } = req.body;

    if (!orderNumber || (!email && !phone)) {
      return res.status(400).json({ message: 'Order number and email or phone are required' });
    }

    const normalizedEmail = email ? String(email).trim().toLowerCase() : '';
    const normalizedPhone = phone ? normalizePhone(phone) : '';

    if (useMockDb()) {
      MockDB.ensureSeedData();
      const orders = await MockDB.find('orders');
      const normalizedOrderNumber = normalizeOrderToken(orderNumber);
      const order = orders.find((entry) =>
        normalizeOrderToken(entry.orderNumber) === normalizedOrderNumber
      );

      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      const user = await MockDB.findOne('users', { _id: order.user });
      const emailMatches = normalizedEmail
        ? (user?.email || '').toLowerCase() === normalizedEmail
        : true;
      const phoneMatches = normalizedPhone
        ? normalizePhone(order.shippingAddress?.phone) === normalizedPhone
        : true;

      if (!emailMatches || !phoneMatches) {
        return res.status(404).json({ message: 'Order not found' });
      }

      return res.json({ order: buildPublicOrder(order) });
    }

    const order = await findOrderByNumber(orderNumber);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const emailMatches = normalizedEmail
      ? (order.user?.email || '').toLowerCase() === normalizedEmail
      : true;
    const phoneMatches = normalizedPhone
      ? normalizePhone(order.shippingAddress?.phone) === normalizedPhone
      : true;

    if (!emailMatches || !phoneMatches) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({ order: buildPublicOrder(order) });
  } catch (error) {
    const { statusCode, message } = getOrderControllerErrorPayload(
      error,
      'Failed to track order'
    );
    res.status(statusCode).json({ message });
  }
};

exports.getMyOrders = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const orders = await MockDB.find('orders', { user: req.user._id });
      return res.json(
        [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      );
    }

    const orders = await Order.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('items.product');
    res.json(orders);
  } catch (error) {
    const { statusCode, message } = getOrderControllerErrorPayload(
      error,
      'Failed to load orders'
    );
    res.status(statusCode).json({ message });
  }
};

exports.createOrderQrCode = async (req, res) => {
  try {
    if (!razorpay && !paymentConfig.upiId) {
      return res.status(400).json({
        message: 'QR payment is not configured. Add Razorpay credentials or UPI_ID in backend/.env.'
      });
    }

    const orderId = req.params.id;

    if (useMockDb()) {
      MockDB.ensureSeedData();
      const order = await MockDB.findById('orders', orderId);
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      if (order.user !== req.user._id && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Not authorized to access this order' });
      }

      const existingImageUrl =
        order.paymentResult?.razorpay_qr_image_url || order.paymentResult?.upi_qr_image_url;
      if (existingImageUrl) {
        return res.json({
          qrCodeId: order.paymentResult?.razorpay_qr_id || `upi-local-${order._id}`,
          imageUrl: existingImageUrl,
          paymentUrl: order.paymentResult?.upi_payment_url || '',
          source: order.paymentResult?.qr_source || 'stored'
        });
      }

      if (razorpay) {
        try {
          const qr = await razorpay.qrCode.create({
            type: 'upi_qr',
            name: `Order ${order.orderNumber}`,
            usage: 'single_use',
            fixed_amount: true,
            payment_amount: Math.round(order.totalPrice * 100),
            description: `Elite Fashion Order ${order.orderNumber}`,
            close_by: Math.floor(Date.now() / 1000) + 15 * 60,
            notes: {
              orderId: order._id
            }
          });

          await MockDB.findByIdAndUpdate('orders', order._id, {
            paymentResult: {
              ...order.paymentResult,
              razorpay_qr_id: qr.id,
              razorpay_qr_image_url: qr.image_url,
              status: 'pending',
              method: 'razorpay_qr',
              provider: 'razorpay',
              qr_source: 'razorpay'
            }
          });

          return res.json({
            qrCodeId: qr.id,
            imageUrl: qr.image_url,
            paymentUrl: qr.payment_url || '',
            source: 'razorpay'
          });
        } catch (error) {
          if (!paymentConfig.upiId) {
            throw error;
          }
        }
      }

      const fallbackQr = await generateFallbackUpiQr(order);
      await MockDB.findByIdAndUpdate('orders', order._id, {
        paymentResult: {
          ...order.paymentResult,
          upi_qr_image_url: fallbackQr.imageUrl,
          upi_payment_url: fallbackQr.paymentUrl,
          status: 'pending',
          method: 'razorpay_qr',
          provider: 'upi',
          qr_source: fallbackQr.source
        }
      });

      return res.json(fallbackQr);
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to access this order' });
    }

    const existingImageUrl =
      order.paymentResult?.razorpay_qr_image_url || order.paymentResult?.upi_qr_image_url;
    if (existingImageUrl) {
      return res.json({
        qrCodeId: order.paymentResult?.razorpay_qr_id || `upi-local-${order._id}`,
        imageUrl: existingImageUrl,
        paymentUrl: order.paymentResult?.upi_payment_url || '',
        source: order.paymentResult?.qr_source || 'stored'
      });
    }

    if (razorpay) {
      try {
        const qr = await razorpay.qrCode.create({
          type: 'upi_qr',
          name: `Order ${order.orderNumber}`,
          usage: 'single_use',
          fixed_amount: true,
          payment_amount: Math.round(order.totalPrice * 100),
          description: `Elite Fashion Order ${order.orderNumber}`,
          close_by: Math.floor(Date.now() / 1000) + 15 * 60,
          notes: {
            orderId: order._id.toString()
          }
        });

        order.paymentResult = {
          ...order.paymentResult,
          razorpay_qr_id: qr.id,
          razorpay_qr_image_url: qr.image_url,
          status: 'pending',
          method: 'razorpay_qr',
          provider: 'razorpay',
          qr_source: 'razorpay'
        };
        await order.save();

        return res.json({
          qrCodeId: qr.id,
          imageUrl: qr.image_url,
          paymentUrl: qr.payment_url || '',
          source: 'razorpay'
        });
      } catch (error) {
        if (!paymentConfig.upiId) {
          throw error;
        }
      }
    }

    const fallbackQr = await generateFallbackUpiQr(order);
    order.paymentResult = {
      ...order.paymentResult,
      upi_qr_image_url: fallbackQr.imageUrl,
      upi_payment_url: fallbackQr.paymentUrl,
      status: 'pending',
      method: 'razorpay_qr',
      provider: 'upi',
      qr_source: fallbackQr.source
    };
    await order.save();

    res.json(fallbackQr);
  } catch (error) {
    const { statusCode, message } = getOrderControllerErrorPayload(
      error,
      'Failed to generate QR code'
    );
    res.status(statusCode).json({ message });
  }
};

exports.getOrderById = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const order = await MockDB.findById('orders', req.params.id);
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }
      if (order.user !== req.user._id && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Not authorized to view this order' });
      }
      return res.json(order);
    }

    const order = await Order.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('items.product');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    res.json(order);
  } catch (error) {
    const { statusCode, message } = getOrderControllerErrorPayload(
      error,
      'Failed to load order'
    );
    res.status(statusCode).json({ message });
  }
};

exports.downloadInvoice = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const order = await MockDB.findById('orders', req.params.id);
      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }
      if (order.user !== req.user._id && req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Not authorized to download this invoice' });
      }

      const pdfBuffer = await generateInvoicePDF(order);

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=invoice-${order.orderNumber}.pdf`);
      return res.send(pdfBuffer);
    }

    const order = await Order.findById(req.params.id)
      .populate('user', 'name email phone')
      .populate('items.product');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.user._id.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to download this invoice' });
    }

    const pdfBuffer = await generateInvoicePDF(order);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${order.orderNumber}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    const { statusCode, message } = getOrderControllerErrorPayload(
      error,
      'Failed to generate invoice'
    );
    res.status(statusCode).json({ message });
  }
};
