const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Category = require('../models/Category');
const Review = require('../models/Review');
const Coupon = require('../models/Coupon');
const AuditLog = require('../models/AuditLog');
const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');
const {
  confirmLiveOrderPayment,
  confirmMockOrderPayment
} = require('../utils/orderPaymentUtils');

const getMockData = () => {
  MockDB.ensureSeedData();
  return MockDB.readData();
};

const getTimestamp = (value) => {
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? 0 : timestamp;
};

const sortByCreatedAtDesc = (items = []) =>
  [...items].sort((a, b) => getTimestamp(b?.createdAt) - getTimestamp(a?.createdAt));

const sortUsersForAdmin = (users = []) =>
  [...users].sort((a, b) => {
    const aRoleWeight = a?.role === 'admin' ? 0 : 1;
    const bRoleWeight = b?.role === 'admin' ? 0 : 1;

    if (aRoleWeight !== bRoleWeight) {
      return aRoleWeight - bRoleWeight;
    }

    return getTimestamp(b?.createdAt) - getTimestamp(a?.createdAt);
  });

const buildSafeUserSummary = (user) => {
  if (!user) return null;

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role || 'user',
    isActive: user.isActive !== false,
    isVerified: user.isVerified === true,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
};

const buildUserMap = (users = []) =>
  new Map(users.map((user) => [String(user._id), buildSafeUserSummary(user)]));

const enrichMockOrder = (order, userMap) => {
  if (!order) return order;

  const resolvedUser =
    typeof order.user === 'string' ? userMap.get(String(order.user)) : buildSafeUserSummary(order.user);

  return {
    ...order,
    user: resolvedUser || order.user
  };
};

const buildTargetSummary = (log, context) => {
  const targetId = String(log?.targetId || '');
  const { userMap, orderMap, productMap, categoryMap, couponMap, reviewMap } = context;

  if (log?.targetType === 'user') {
    const user = userMap.get(targetId);
    return {
      targetLabel: user?.name || user?.email || targetId || 'User',
      targetMeta: user?.email || user?.role || ''
    };
  }

  if (log?.targetType === 'order') {
    const order = orderMap.get(targetId);
    return {
      targetLabel: order?.orderNumber || targetId || 'Order',
      targetMeta:
        order?.shippingAddress?.fullName || order?.user?.name || order?.user?.email || ''
    };
  }

  if (log?.targetType === 'product') {
    const product = productMap.get(targetId);
    return {
      targetLabel: product?.name || targetId || 'Product',
      targetMeta: product?.brand || ''
    };
  }

  if (log?.targetType === 'category') {
    const category = categoryMap.get(targetId);
    return {
      targetLabel: category?.name || targetId || 'Category',
      targetMeta: category?.description || ''
    };
  }

  if (log?.targetType === 'coupon') {
    const coupon = couponMap.get(targetId);
    return {
      targetLabel: coupon?.code || targetId || 'Coupon',
      targetMeta: coupon?.description || ''
    };
  }

  if (log?.targetType === 'review') {
    const review = reviewMap.get(targetId);
    return {
      targetLabel: review?.title || targetId || 'Review',
      targetMeta: review?.product || ''
    };
  }

  return {
    targetLabel: targetId || log?.targetType || 'Record',
    targetMeta: ''
  };
};

const enrichMockAuditLog = (log, context) => {
  const actor =
    context.userMap.get(String(log?.actorId || '')) ||
    buildSafeUserSummary(log?.actor);
  const targetSummary = buildTargetSummary(log, context);

  return {
    ...log,
    actor: actor || null,
    actorId: log?.actorId || actor?._id,
    actorEmail: log?.actorEmail || actor?.email,
    ...targetSummary
  };
};

const createAuditLog = async ({ actor, action, targetType, targetId, details }) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      await MockDB.create('auditLogs', {
        actorId: actor?._id,
        actorEmail: actor?.email,
        action,
        targetType,
        targetId,
        details
      });
      return;
    }

    await AuditLog.create({
      actor: actor?._id,
      actorEmail: actor?.email,
      action,
      targetType,
      targetId,
      details
    });
  } catch (error) {
    console.error('Audit log error:', error);
  }
};

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['true', '1', 'yes', 'y'].includes(normalized)) return true;
  if (['false', '0', 'no', 'n'].includes(normalized)) return false;
  return fallback;
};

const parseNumber = (value, fallback = 0) => {
  if (value === undefined || value === null || value === '') return fallback;
  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : fallback;
};

const parseList = (value) => {
  if (!value) return [];
  return String(value)
    .split(/[|;,]/)
    .map((item) => item.trim())
    .filter(Boolean);
};

const parseCsvLine = (line) => {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
      continue;
    }

    current += char;
  }

  result.push(current);
  return result;
};

const parseCsv = (content) => {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length === 0) {
    return { headers: [], rows: [] };
  }

  const headers = parseCsvLine(lines[0]).map((header) => header.trim());
  const rows = lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    return headers.reduce((acc, header, index) => {
      acc[header] = values[index] !== undefined ? values[index] : '';
      return acc;
    }, {});
  });

  return { headers, rows };
};

const escapeCsvValue = (value) => {
  if (value === undefined || value === null) return '';
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const toCsv = (headers, rows) => {
  const headerLine = headers.join(',');
  const bodyLines = rows.map((row) =>
    headers.map((header) => escapeCsvValue(row[header])).join(',')
  );
  return [headerLine, ...bodyLines].join('\n');
};

const resolveCategoryId = (value, categoryNameMap, categoryIdSet) => {
  if (!value) return null;
  const normalized = String(value).trim();
  if (categoryIdSet.has(normalized)) return normalized;
  const lower = normalized.toLowerCase();
  return categoryNameMap.get(lower) || null;
};

const REPORT_PERIOD_CONFIG = {
  weekly: {
    key: 'weekly',
    bucket: 'day'
  },
  monthly: {
    key: 'monthly',
    bucket: 'day'
  },
  yearly: {
    key: 'yearly',
    bucket: 'month'
  }
};

const DEFAULT_REPORT_PERIOD = REPORT_PERIOD_CONFIG.monthly.key;

const getReportPeriod = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  return REPORT_PERIOD_CONFIG[normalized]?.key || DEFAULT_REPORT_PERIOD;
};

const startOfUtcDay = (date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 0, 0, 0, 0));

const endOfUtcDay = (date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), 23, 59, 59, 999));

const startOfUtcMonth = (date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0, 0));

const addUtcDays = (date, days) => {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
};

const addUtcMonths = (date, months) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + months, 1, 0, 0, 0, 0));

const formatDayKey = (date) => date.toISOString().slice(0, 10);

const formatMonthKey = (date) =>
  `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;

const parseDateInput = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getReportWindow = (period, now = new Date()) => {
  if (period === REPORT_PERIOD_CONFIG.weekly.key) {
    return {
      startDate: startOfUtcDay(addUtcDays(now, -6)),
      endDate: now
    };
  }

  if (period === REPORT_PERIOD_CONFIG.yearly.key) {
    return {
      startDate: startOfUtcMonth(addUtcMonths(now, -11)),
      endDate: now
    };
  }

  return {
    startDate: startOfUtcDay(addUtcDays(now, -29)),
    endDate: now
  };
};

const resolveDateRange = (period, startDateValue, endDateValue) => {
  const fallbackWindow = getReportWindow(period);
  const parsedStartDate = parseDateInput(startDateValue);
  const parsedEndDate = parseDateInput(endDateValue);

  return {
    startDate: parsedStartDate ? startOfUtcDay(parsedStartDate) : fallbackWindow.startDate,
    endDate: parsedEndDate ? endOfUtcDay(parsedEndDate) : fallbackWindow.endDate
  };
};

const normalizeSalesBucket = (bucket) => ({
  _id: String(bucket?._id || ''),
  totalSales: Number(bucket?.totalSales || 0),
  orderCount: Number(bucket?.orderCount || 0)
});

const buildSalesBuckets = (period, startDate, endDate, aggregatedBuckets = []) => {
  const bucketType = REPORT_PERIOD_CONFIG[period]?.bucket || REPORT_PERIOD_CONFIG.monthly.bucket;
  const bucketMap = new Map(
    aggregatedBuckets.map((bucket) => {
      const normalizedBucket = normalizeSalesBucket(bucket);
      return [normalizedBucket._id, normalizedBucket];
    })
  );

  const filledBuckets = [];

  if (bucketType === 'month') {
    for (
      let cursor = startOfUtcMonth(startDate);
      cursor <= startOfUtcMonth(endDate);
      cursor = addUtcMonths(cursor, 1)
    ) {
      const key = formatMonthKey(cursor);
      filledBuckets.push(
        bucketMap.get(key) || {
          _id: key,
          totalSales: 0,
          orderCount: 0
        }
      );
    }
    return filledBuckets;
  }

  for (
    let cursor = startOfUtcDay(startDate);
    cursor <= startOfUtcDay(endDate);
    cursor = addUtcDays(cursor, 1)
  ) {
    const key = formatDayKey(cursor);
    filledBuckets.push(
      bucketMap.get(key) || {
        _id: key,
        totalSales: 0,
        orderCount: 0
      }
    );
  }

  return filledBuckets;
};

const buildMockTopSellingProducts = (orders) => {
  const groupedProducts = new Map();

  orders.forEach((order) => {
    (order.items || []).forEach((item) => {
      const productId = String(item.product || item.name || 'unknown-product');
      const existing = groupedProducts.get(productId) || {
        _id: productId,
        name: item.name || 'Product',
        totalQuantity: 0,
        totalRevenue: 0
      };

      existing.totalQuantity += Number(item.quantity || 0);
      existing.totalRevenue += Number(item.price || 0) * Number(item.quantity || 0);
      groupedProducts.set(productId, existing);
    });
  });

  return [...groupedProducts.values()]
    .sort((a, b) => b.totalQuantity - a.totalQuantity || b.totalRevenue - a.totalRevenue)
    .slice(0, 10);
};

exports.getDashboardStats = async (req, res) => {
  try {
    if (useMockDb()) {
      const data = getMockData();
      const users = data.users || [];
      const userMap = buildUserMap(users);
      const products = data.products || [];
      const orders = data.orders || [];

      const totalUsers = users.filter((user) => user.role !== 'admin').length;
      const totalProducts = products.length;
      const totalOrders = orders.length;
      const totalRevenue = orders
        .filter((order) => order.isPaid)
        .reduce((sum, order) => sum + (order.totalPrice || 0), 0);

      const recentOrders = sortByCreatedAtDesc(orders)
        .slice(0, 10);

      const topProducts = [...products]
        .filter((product) => product.isActive !== false)
        .sort((a, b) => (b.rating || 0) - (a.rating || 0))
        .slice(0, 5);

      return res.json({
        totalUsers,
        totalProducts,
        totalOrders,
        totalRevenue,
        recentOrders: recentOrders.map((order) => enrichMockOrder(order, userMap)),
        topProducts
      });
    }

    const totalUsers = await User.countDocuments({ role: 'user' });
    const totalProducts = await Product.countDocuments();
    const totalOrders = await Order.countDocuments();
    const totalRevenue = await Order.aggregate([
      { $match: { isPaid: true } },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } }
    ]);

    const recentOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('user', 'name email');

    const topProducts = await Product.find({ isActive: true })
      .sort({ rating: -1, numReviews: -1 })
      .limit(5);

    res.json({
      totalUsers,
      totalProducts,
      totalOrders,
      totalRevenue: totalRevenue[0]?.total || 0,
      recentOrders,
      topProducts
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    if (useMockDb()) {
      const data = getMockData();
      const users = sortUsersForAdmin(
        (data.users || []).map(({ password, ...rest }) => rest)
      );
      return res.json(users);
    }

    const users = await User.find({}).select('-password');
    res.json(
      sortUsersForAdmin(
        users.map((user) => (typeof user.toObject === 'function' ? user.toObject() : user))
      )
    );
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.activateAllUsers = async (req, res) => {
  try {
    if (useMockDb()) {
      const data = getMockData();
      const inactiveUsers = (data.users || []).filter((user) => user.isActive === false);
      let didUpdateUsers = false;

      data.users = (data.users || []).map((user) => {
        if (user.isActive === false) {
          didUpdateUsers = true;
          return {
            ...user,
            isActive: true,
            updatedAt: new Date().toISOString()
          };
        }

        return user;
      });

      if (didUpdateUsers) {
        MockDB.writeData(data);
      }

      await createAuditLog({
        actor: req.user,
        action: 'user.bulk.activated',
        targetType: 'user',
        targetId: 'all-users',
        details: { updatedCount: inactiveUsers.length }
      });

      const refreshedData = getMockData();
      const users = sortUsersForAdmin(
        (refreshedData.users || []).map(({ password, ...rest }) => rest)
      );

      return res.json({
        message:
          inactiveUsers.length > 0
            ? 'All users activated successfully'
            : 'All users are already active',
        updatedCount: inactiveUsers.length,
        users
      });
    }

    const inactiveUsers = await User.find({ isActive: false }).select('_id');
    const updatedCount = inactiveUsers.length;

    if (updatedCount > 0) {
      await User.updateMany({ isActive: false }, { $set: { isActive: true } });
    }

    await createAuditLog({
      actor: req.user,
      action: 'user.bulk.activated',
      targetType: 'user',
      targetId: 'all-users',
      details: { updatedCount }
    });

    const users = await User.find({}).select('-password');

    res.json({
      message:
        updatedCount > 0 ? 'All users activated successfully' : 'All users are already active',
      updatedCount,
      users: sortUsersForAdmin(
        users.map((user) => (typeof user.toObject === 'function' ? user.toObject() : user))
      )
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateUserStatus = async (req, res) => {
  try {
    if (useMockDb()) {
      const existingUser = await MockDB.findById('users', req.params.id);

      if (!existingUser) {
        return res.status(404).json({ message: 'User not found' });
      }

      const user = await MockDB.findByIdAndUpdate(
        'users',
        req.params.id,
        { isActive: req.body.isActive }
      );

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      const { password, ...safeUser } = user;
      await createAuditLog({
        actor: req.user,
        action: 'user.status.updated',
        targetType: 'user',
        targetId: user._id,
        details: { from: existingUser.isActive, to: user.isActive }
      });
      return res.json(safeUser);
    }

    const existingUser = await User.findById(req.params.id).select('-password');

    if (!existingUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive: req.body.isActive },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await createAuditLog({
      actor: req.user,
      action: 'user.status.updated',
      targetType: 'user',
      targetId: user._id.toString(),
      details: { from: existingUser.isActive, to: user.isActive }
    });

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllOrders = async (req, res) => {
  try {
    if (useMockDb()) {
      const data = getMockData();
      const userMap = buildUserMap(data.users || []);
      const orders = sortByCreatedAtDesc(data.orders || []).map((order) =>
        enrichMockOrder(order, userMap)
      );
      return res.json(orders);
    }

    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate('user', 'name email');
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateOrderStatus = async (req, res) => {
  try {
    if (useMockDb()) {
      const order = await MockDB.findById('orders', req.params.id);

      if (!order) {
        return res.status(404).json({ message: 'Order not found' });
      }

      const previousStatus = order.orderStatus;
      const update = { orderStatus: req.body.orderStatus };
      if (req.body.orderStatus === 'delivered') {
        update.deliveredAt = Date.now();
      }

      if (
        req.body.orderStatus === 'confirmed' &&
        !order.isPaid &&
        ['upi_manual', 'razorpay_qr'].includes(order.paymentMethod)
      ) {
        const { order: confirmedOrder } = await confirmMockOrderPayment({
          order: {
            ...order,
            orderStatus: req.body.orderStatus
          },
          paymentResult: {
            method: order.paymentMethod,
            provider: order.paymentMethod === 'razorpay_qr' ? 'razorpay' : 'upi'
          }
        });

        if (update.deliveredAt) {
          const deliveredOrder = await MockDB.findByIdAndUpdate('orders', confirmedOrder._id, {
            deliveredAt: update.deliveredAt
          });
          await createAuditLog({
            actor: req.user,
            action: 'order.status.updated',
            targetType: 'order',
            targetId: order._id,
            details: { from: order.orderStatus, to: update.orderStatus }
          });
          return res.json(deliveredOrder);
        }

        await createAuditLog({
          actor: req.user,
          action: 'order.status.updated',
          targetType: 'order',
          targetId: order._id,
          details: { from: order.orderStatus, to: update.orderStatus }
        });
        return res.json(confirmedOrder);
      }

      const updated = await MockDB.findByIdAndUpdate('orders', order._id, update);
      await createAuditLog({
        actor: req.user,
        action: 'order.status.updated',
        targetType: 'order',
        targetId: order._id,
        details: { from: order.orderStatus, to: update.orderStatus }
      });
      return res.json(updated);
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const previousStatus = order.orderStatus;
    order.orderStatus = req.body.orderStatus;

    if (req.body.orderStatus === 'delivered') {
      order.deliveredAt = Date.now();
    }

    if (
      req.body.orderStatus === 'confirmed' &&
      !order.isPaid &&
      ['upi_manual', 'razorpay_qr'].includes(order.paymentMethod)
    ) {
      await confirmLiveOrderPayment({
        order,
        paymentResult: {
          method: order.paymentMethod,
          provider: order.paymentMethod === 'razorpay_qr' ? 'razorpay' : 'upi'
        }
      });
    } else {
      await order.save();
    }

    await createAuditLog({
      actor: req.user,
      action: 'order.status.updated',
      targetType: 'order',
      targetId: order._id.toString(),
      details: { from: previousStatus, to: req.body.orderStatus }
    });

    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAuditLogs = async (req, res) => {
  try {
    if (useMockDb()) {
      const data = getMockData();
      const users = data.users || [];
      const userMap = buildUserMap(users);
      const orderMap = new Map(
        (data.orders || []).map((order) => [
          String(order._id),
          enrichMockOrder(order, userMap)
        ])
      );
      const productMap = new Map((data.products || []).map((product) => [String(product._id), product]));
      const categoryMap = new Map(
        (data.categories || []).map((category) => [String(category._id), category])
      );
      const couponMap = new Map((data.coupons || []).map((coupon) => [String(coupon._id), coupon]));
      const reviewMap = new Map((data.reviews || []).map((review) => [String(review._id), review]));
      const logs = sortByCreatedAtDesc(data.auditLogs || []).map((log) =>
        enrichMockAuditLog(log, {
          userMap,
          orderMap,
          productMap,
          categoryMap,
          couponMap,
          reviewMap
        })
      );
      return res.json(logs);
    }

    const logs = await AuditLog.find()
      .sort({ createdAt: -1 })
      .populate('actor', 'name email role');

    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getPendingReviews = async (req, res) => {
  try {
    if (useMockDb()) {
      const data = getMockData();
      const reviews = (data.reviews || [])
        .filter((review) => review.isApproved === false)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return res.json(reviews);
    }

    const reviews = await Review.find({ isApproved: false })
      .populate('user', 'name email')
      .populate('product', 'name')
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.approveReview = async (req, res) => {
  try {
    if (useMockDb()) {
      const review = await MockDB.findById('reviews', req.params.id);

      if (!review) {
        return res.status(404).json({ message: 'Review not found' });
      }

      const updated = await MockDB.findByIdAndUpdate('reviews', review._id, { isApproved: true });
      return res.json(updated);
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      { isApproved: true },
      { new: true }
    );

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    const reviews = await Review.find({ product: review.product, isApproved: true });
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await Product.findByIdAndUpdate(review.product, {
      rating: avgRating,
      numReviews: reviews.length
    });

    res.json(review);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteReview = async (req, res) => {
  try {
    if (useMockDb()) {
      const review = await MockDB.deleteById('reviews', req.params.id);

      if (!review) {
        return res.status(404).json({ message: 'Review not found' });
      }

      return res.json({ message: 'Review deleted successfully' });
    }

    const review = await Review.findByIdAndDelete(req.params.id);

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    const reviews = await Review.find({ product: review.product, isApproved: true });
    const avgRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

    await Product.findByIdAndUpdate(review.product, {
      rating: avgRating,
      numReviews: reviews.length
    });

    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createCoupon = async (req, res) => {
  try {
    if (useMockDb()) {
      const coupon = await MockDB.create('coupons', req.body);
      return res.status(201).json(coupon);
    }

    const coupon = await Coupon.create(req.body);
    res.status(201).json(coupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllCoupons = async (req, res) => {
  try {
    if (useMockDb()) {
      const data = getMockData();
      const coupons = [...(data.coupons || [])].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
      );
      return res.json(coupons);
    }

    const coupons = await Coupon.find().sort({ createdAt: -1 });
    res.json(coupons);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateCoupon = async (req, res) => {
  try {
    if (useMockDb()) {
      const coupon = await MockDB.findByIdAndUpdate('coupons', req.params.id, req.body);
      if (!coupon) {
        return res.status(404).json({ message: 'Coupon not found' });
      }
      return res.json(coupon);
    }

    const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
    
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found' });
    }

    res.json(coupon);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteCoupon = async (req, res) => {
  try {
    if (useMockDb()) {
      const coupon = await MockDB.deleteById('coupons', req.params.id);
      if (!coupon) {
        return res.status(404).json({ message: 'Coupon not found' });
      }
      return res.json({ message: 'Coupon deleted successfully' });
    }

    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    
    if (!coupon) {
      return res.status(404).json({ message: 'Coupon not found' });
    }

    res.json({ message: 'Coupon deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getSalesReport = async (req, res) => {
  try {
    const period = getReportPeriod(req.query.period);
    const { startDate, endDate } = resolveDateRange(period, req.query.startDate, req.query.endDate);
    const bucketFormat =
      REPORT_PERIOD_CONFIG[period]?.bucket === 'month' ? '%Y-%m' : '%Y-%m-%d';

    if (useMockDb()) {
      const data = getMockData();
      const filteredOrders = (data.orders || []).filter((order) => {
        if (!order.isPaid) return false;
        const createdAt = new Date(order.createdAt);
        if (Number.isNaN(createdAt.getTime())) return false;
        return createdAt >= startDate && createdAt <= endDate;
      });

      const aggregatedSalesData = filteredOrders.reduce((acc, order) => {
        const createdAt = new Date(order.createdAt);
        const bucketKey =
          REPORT_PERIOD_CONFIG[period]?.bucket === 'month'
            ? formatMonthKey(createdAt)
            : formatDayKey(createdAt);

        if (!acc[bucketKey]) {
          acc[bucketKey] = { _id: bucketKey, totalSales: 0, orderCount: 0 };
        }

        acc[bucketKey].totalSales += Number(order.totalPrice || 0);
        acc[bucketKey].orderCount += 1;
        return acc;
      }, {});

      const salesData = buildSalesBuckets(
        period,
        startDate,
        endDate,
        Object.values(aggregatedSalesData)
      );
      const totalRevenue = filteredOrders.reduce((sum, order) => sum + Number(order.totalPrice || 0), 0);

      return res.json({
        period,
        salesData,
        totalRevenue,
        topSellingProducts: buildMockTopSellingProducts(filteredOrders)
      });
    }

    const match = { isPaid: true };
    match.createdAt = {
      $gte: startDate,
      $lte: endDate
    };

    const salesDataResult = await Order.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: bucketFormat, date: '$createdAt' } },
          totalSales: { $sum: '$totalPrice' },
          orderCount: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const totalRevenue = await Order.aggregate([
      { $match: match },
      { $group: { _id: null, total: { $sum: '$totalPrice' } } }
    ]);

    const topSellingProducts = await Order.aggregate([
      { $match: match },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          totalQuantity: { $sum: '$items.quantity' },
          totalRevenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } }
        }
      },
      { $sort: { totalQuantity: -1, totalRevenue: -1 } },
      { $limit: 10 }
    ]);

    const salesData = buildSalesBuckets(period, startDate, endDate, salesDataResult);

    res.json({
      period,
      salesData,
      totalRevenue: totalRevenue[0]?.total || 0,
      topSellingProducts
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.uploadImages = async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'No files uploaded' });
    }

    const host = `${req.protocol}://${req.get('host')}`;
    const files = req.files.map((file) => ({
      filename: file.filename,
      url: `${host}/uploads/${file.filename}`
    }));

    res.status(201).json({ files });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.exportProductsCsv = async (req, res) => {
  try {
    let products = [];
    let categories = [];

    if (useMockDb()) {
      const data = getMockData();
      products = data.products || [];
      categories = data.categories || [];
    } else {
      products = await Product.find({}).populate('category', 'name');
      categories = await Category.find({}, '_id name');
    }

    const categoryMap = new Map(categories.map((category) => [String(category._id), category.name]));

    const rows = products.map((product) => {
      const categoryId =
        typeof product.category === 'string' ? product.category : product.category?._id || '';
      const categoryName =
        typeof product.category === 'object'
          ? product.category?.name
          : categoryMap.get(String(categoryId)) || '';

      return {
        id: product._id,
        name: product.name,
        description: product.description,
        price: product.price,
        discountPrice: product.discountPrice || '',
        categoryId: categoryId || '',
        category: categoryName || '',
        brand: product.brand,
        images: Array.isArray(product.images) ? product.images.join('|') : '',
        sizes: Array.isArray(product.sizes) ? product.sizes.join('|') : '',
        colors: Array.isArray(product.colors) ? product.colors.join('|') : '',
        tags: Array.isArray(product.tags) ? product.tags.join('|') : '',
        stock: product.stock,
        isFeatured: product.isFeatured ? 'true' : 'false',
        isActive: product.isActive === false ? 'false' : 'true',
        createdAt: product.createdAt || ''
      };
    });

    const headers = [
      'id',
      'name',
      'description',
      'price',
      'discountPrice',
      'categoryId',
      'category',
      'brand',
      'images',
      'sizes',
      'colors',
      'tags',
      'stock',
      'isFeatured',
      'isActive',
      'createdAt'
    ];

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="products-${Date.now()}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.importProductsCsv = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'CSV file is required' });
    }

    const content = req.file.buffer.toString('utf8');
    const { rows } = parseCsv(content);

    if (!rows.length) {
      return res.status(400).json({ message: 'CSV contains no data rows' });
    }

    let categories = [];
    if (useMockDb()) {
      const data = getMockData();
      categories = data.categories || [];
    } else {
      categories = await Category.find({}, '_id name');
    }

    const categoryNameMap = new Map(
      categories.map((category) => [category.name.toLowerCase(), String(category._id)])
    );
    const categoryIdSet = new Set(categories.map((category) => String(category._id)));

    let created = 0;
    let updated = 0;
    let skipped = 0;
    const errors = [];

    for (const row of rows) {
      const rowId = row.id || row._id || row.productId;
      const name = row.name?.trim();
      const description = row.description?.trim();
      const price = parseNumber(row.price, null);
      const brand = row.brand?.trim();

      const categoryValue = row.categoryId || row.category;
      const resolvedCategoryId = resolveCategoryId(categoryValue, categoryNameMap, categoryIdSet);

      if (!name || !description || price === null || !brand || !resolvedCategoryId) {
        skipped += 1;
        errors.push({
          row: rowId || name || 'unknown',
          message: 'Missing required fields (name, description, price, brand, category).'
        });
        continue;
      }

      const payload = {
        name,
        description,
        price,
        category: resolvedCategoryId,
        brand,
        stock: parseNumber(row.stock, 0),
        isFeatured:
          row.isFeatured !== undefined && row.isFeatured !== ''
            ? parseBoolean(row.isFeatured, false)
            : false,
        isActive:
          row.isActive !== undefined && row.isActive !== ''
            ? parseBoolean(row.isActive, true)
            : true
      };

      const discountPrice = parseNumber(row.discountPrice, null);
      if (discountPrice !== null) {
        payload.discountPrice = discountPrice;
      }

      const images = parseList(row.images);
      if (images.length > 0) payload.images = images;

      const sizes = parseList(row.sizes);
      if (sizes.length > 0) payload.sizes = sizes;

      const colors = parseList(row.colors);
      if (colors.length > 0) payload.colors = colors;

      const tags = parseList(row.tags);
      if (tags.length > 0) payload.tags = tags;

      if (useMockDb()) {
        if (rowId) {
          const updatedProduct = await MockDB.findByIdAndUpdate('products', rowId, payload);
          if (updatedProduct) {
            updated += 1;
          } else {
            skipped += 1;
            errors.push({ row: rowId, message: 'Product not found for update.' });
          }
        } else {
          await MockDB.create('products', payload);
          created += 1;
        }
      } else {
        if (rowId) {
          const updatedProduct = await Product.findByIdAndUpdate(rowId, payload, { new: true });
          if (updatedProduct) {
            updated += 1;
          } else {
            skipped += 1;
            errors.push({ row: rowId, message: 'Product not found for update.' });
          }
        } else {
          await Product.create(payload);
          created += 1;
        }
      }
    }

    res.json({ created, updated, skipped, errors: errors.slice(0, 50) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.exportCouponsCsv = async (req, res) => {
  try {
    let coupons = [];
    if (useMockDb()) {
      const data = getMockData();
      coupons = data.coupons || [];
    } else {
      coupons = await Coupon.find({});
    }

    const rows = coupons.map((coupon) => ({
      id: coupon._id,
      code: coupon.code,
      description: coupon.description || '',
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minPurchase: coupon.minPurchase || '',
      maxDiscount: coupon.maxDiscount || '',
      usageLimit: coupon.usageLimit || '',
      usedCount: coupon.usedCount || 0,
      validFrom: coupon.validFrom ? new Date(coupon.validFrom).toISOString().slice(0, 10) : '',
      validUntil: coupon.validUntil ? new Date(coupon.validUntil).toISOString().slice(0, 10) : '',
      isActive: coupon.isActive === false ? 'false' : 'true',
      createdAt: coupon.createdAt || ''
    }));

    const headers = [
      'id',
      'code',
      'description',
      'discountType',
      'discountValue',
      'minPurchase',
      'maxDiscount',
      'usageLimit',
      'usedCount',
      'validFrom',
      'validUntil',
      'isActive',
      'createdAt'
    ];

    const csv = toCsv(headers, rows);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="coupons-${Date.now()}.csv"`);
    res.send(csv);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.importCouponsCsv = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'CSV file is required' });
    }

    const content = req.file.buffer.toString('utf8');
    const { rows } = parseCsv(content);

    if (!rows.length) {
      return res.status(400).json({ message: 'CSV contains no data rows' });
    }

    let created = 0;
    let updated = 0;
    let skipped = 0;
    const errors = [];

    for (const row of rows) {
      const rowId = row.id || row._id;
      const code = row.code?.trim();
      const discountType = row.discountType?.trim() || 'percentage';
      const discountValue = parseNumber(row.discountValue, null);
      const validFrom = row.validFrom?.trim();
      const validUntil = row.validUntil?.trim();

      if (!code || discountValue === null || !validFrom || !validUntil) {
        skipped += 1;
        errors.push({
          row: rowId || code || 'unknown',
          message: 'Missing required fields (code, discountValue, validFrom, validUntil).'
        });
        continue;
      }

      const payload = {
        code: code.toUpperCase(),
        description: row.description?.trim() || '',
        discountType: discountType === 'fixed' ? 'fixed' : 'percentage',
        discountValue,
        minPurchase: parseNumber(row.minPurchase, 0),
        maxDiscount: row.maxDiscount ? parseNumber(row.maxDiscount, undefined) : undefined,
        usageLimit: row.usageLimit ? parseNumber(row.usageLimit, undefined) : undefined,
        validFrom,
        validUntil,
        isActive:
          row.isActive !== undefined && row.isActive !== ''
            ? parseBoolean(row.isActive, true)
            : true
      };

      if (useMockDb()) {
        if (rowId) {
          const updatedCoupon = await MockDB.findByIdAndUpdate('coupons', rowId, payload);
          if (updatedCoupon) {
            updated += 1;
          } else {
            skipped += 1;
            errors.push({ row: rowId, message: 'Coupon not found for update.' });
          }
        } else {
          await MockDB.create('coupons', payload);
          created += 1;
        }
      } else {
        if (rowId) {
          const updatedCoupon = await Coupon.findByIdAndUpdate(rowId, payload, { new: true });
          if (updatedCoupon) {
            updated += 1;
          } else {
            skipped += 1;
            errors.push({ row: rowId, message: 'Coupon not found for update.' });
          }
        } else {
          await Coupon.create(payload);
          created += 1;
        }
      }
    }

    res.json({ created, updated, skipped, errors: errors.slice(0, 50) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
