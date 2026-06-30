const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { loadEnv } = require('../config/env');
const { buildMongoConnectionString } = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const Review = require('../models/Review');
const Coupon = require('../models/Coupon');
const AuditLog = require('../models/AuditLog');
const ReturnRequest = require('../models/ReturnRequest');

loadEnv();

const MOCK_DB_FILE = path.join(__dirname, '..', 'data', 'mockdb.json');
const ObjectId = mongoose.Types.ObjectId;

const readMockDb = () => JSON.parse(fs.readFileSync(MOCK_DB_FILE, 'utf8'));

const createIdMap = (items = []) => {
  const map = new Map();

  items.forEach((item) => {
    map.set(String(item._id), new ObjectId());
  });

  return map;
};

const toDate = (value) => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const mapId = (map, value) => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  return map.get(String(value));
};

const omitUndefined = (value) => {
  if (Array.isArray(value)) {
    return value
      .map((entry) => omitUndefined(entry))
      .filter((entry) => entry !== undefined);
  }

  if (
    value &&
    typeof value === 'object' &&
    !(value instanceof Date) &&
    !(value instanceof ObjectId) &&
    !Buffer.isBuffer(value)
  ) {
    const result = {};

    Object.entries(value).forEach(([key, entry]) => {
      const cleaned = omitUndefined(entry);
      if (cleaned !== undefined) {
        result[key] = cleaned;
      }
    });

    return result;
  }

  return value === undefined ? undefined : value;
};

const normalizeAddress = (address = {}) =>
  omitUndefined({
    _id: new ObjectId(),
    fullName: address.fullName,
    phone: address.phone,
    addressLine1: address.addressLine1,
    addressLine2: address.addressLine2,
    city: address.city,
    state: address.state,
    pincode: address.pincode,
    isDefault: Boolean(address.isDefault)
  });

const normalizeShippingAddress = (address = {}) =>
  omitUndefined({
    fullName: address.fullName,
    phone: address.phone,
    addressLine1: address.addressLine1,
    addressLine2: address.addressLine2,
    city: address.city,
    state: address.state,
    pincode: address.pincode
  });

const normalizeEmailNotification = (emailNotification = {}) =>
  omitUndefined({
    recipient: emailNotification.recipient,
    status: emailNotification.status,
    errorCode: emailNotification.errorCode,
    errorMessage: emailNotification.errorMessage,
    sentAt: toDate(emailNotification.sentAt),
    lastAttemptAt: toDate(emailNotification.lastAttemptAt)
  });

const buildDocuments = (data) => {
  const idMaps = {
    users: createIdMap(data.users),
    categories: createIdMap(data.categories),
    products: createIdMap(data.products),
    orders: createIdMap(data.orders),
    carts: createIdMap(data.carts),
    wishlists: createIdMap(data.wishlists),
    reviews: createIdMap(data.reviews),
    coupons: createIdMap(data.coupons),
    auditLogs: createIdMap(data.auditLogs),
    returnRequests: createIdMap(data.returnRequests)
  };

  const categoryDocs = (data.categories || []).map((category) =>
    omitUndefined({
      _id: mapId(idMaps.categories, category._id),
      name: category.name,
      description: category.description,
      image: category.image,
      isActive: category.isActive !== false,
      parentCategory: mapId(idMaps.categories, category.parentCategory),
      slug: category.slug,
      createdAt: toDate(category.createdAt),
      updatedAt: toDate(category.updatedAt)
    })
  );

  const userDocs = (data.users || []).map((user) =>
    omitUndefined({
      _id: mapId(idMaps.users, user._id),
      name: user.name,
      email: String(user.email || '').trim().toLowerCase(),
      password: user.password,
      phone: user.phone,
      role: user.role || 'user',
      addresses: Array.isArray(user.addresses) ? user.addresses.map(normalizeAddress) : [],
      resetPasswordToken: user.resetPasswordToken,
      resetPasswordExpire: toDate(user.resetPasswordExpire),
      isVerified:
        user.isVerified !== undefined ? Boolean(user.isVerified) : user.role === 'admin',
      emailOtpHash: user.emailOtpHash,
      emailOtpExpires: toDate(user.emailOtpExpires),
      emailOtpLastSentAt: toDate(user.emailOtpLastSentAt),
      loginOtpHash: user.loginOtpHash,
      loginOtpExpires: toDate(user.loginOtpExpires),
      loginOtpLastSentAt: toDate(user.loginOtpLastSentAt),
      isActive: user.isActive !== false,
      createdAt: toDate(user.createdAt),
      updatedAt: toDate(user.updatedAt)
    })
  );

  const productDocs = (data.products || []).map((product) =>
    omitUndefined({
      _id: mapId(idMaps.products, product._id),
      name: product.name,
      description: product.description,
      price: Number(product.price || 0),
      discountPrice:
        product.discountPrice === undefined ? undefined : Number(product.discountPrice || 0),
      category: mapId(idMaps.categories, product.category),
      brand: product.brand,
      images: Array.isArray(product.images) ? product.images : [],
      sizes: Array.isArray(product.sizes) ? product.sizes : [],
      colors: Array.isArray(product.colors) ? product.colors : [],
      stock: Number(product.stock || 0),
      rating: Number(product.rating || 0),
      numReviews: Number(product.numReviews || 0),
      isFeatured: Boolean(product.isFeatured),
      isActive: product.isActive !== false,
      slug: product.slug,
      tags: Array.isArray(product.tags) ? product.tags : [],
      createdAt: toDate(product.createdAt),
      updatedAt: toDate(product.updatedAt)
    })
  );

  const couponDocs = (data.coupons || []).map((coupon) =>
    omitUndefined({
      _id: mapId(idMaps.coupons, coupon._id),
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue || 0),
      minPurchase: Number(coupon.minPurchase || 0),
      maxDiscount: coupon.maxDiscount === undefined ? undefined : Number(coupon.maxDiscount || 0),
      usageLimit: coupon.usageLimit === undefined ? undefined : Number(coupon.usageLimit || 0),
      usedCount: Number(coupon.usedCount || 0),
      validFrom: toDate(coupon.validFrom),
      validUntil: toDate(coupon.validUntil),
      isActive: coupon.isActive !== false,
      applicableCategories: Array.isArray(coupon.applicableCategories)
        ? coupon.applicableCategories
            .map((value) => mapId(idMaps.categories, value))
            .filter(Boolean)
        : [],
      applicableProducts: Array.isArray(coupon.applicableProducts)
        ? coupon.applicableProducts.map((value) => mapId(idMaps.products, value)).filter(Boolean)
        : [],
      createdAt: toDate(coupon.createdAt),
      updatedAt: toDate(coupon.updatedAt)
    })
  );

  const orderDocs = (data.orders || []).map((order) =>
    omitUndefined({
      _id: mapId(idMaps.orders, order._id),
      user: mapId(idMaps.users, order.user),
      orderNumber: order.orderNumber,
      items: Array.isArray(order.items)
        ? order.items.map((item) =>
            omitUndefined({
              product: mapId(idMaps.products, item.product),
              name: item.name,
              quantity: Number(item.quantity || 0),
              size: item.size,
              color: item.color,
              price: Number(item.price || 0),
              image: item.image
            })
          )
        : [],
      shippingAddress: normalizeShippingAddress(order.shippingAddress),
      paymentMethod: order.paymentMethod || 'cod',
      paymentResult: omitUndefined({
        razorpay_order_id: order.paymentResult?.razorpay_order_id,
        razorpay_payment_id: order.paymentResult?.razorpay_payment_id,
        razorpay_signature: order.paymentResult?.razorpay_signature,
        razorpay_qr_id: order.paymentResult?.razorpay_qr_id,
        razorpay_qr_image_url: order.paymentResult?.razorpay_qr_image_url,
        upi_qr_image_url: order.paymentResult?.upi_qr_image_url,
        upi_payment_url: order.paymentResult?.upi_payment_url,
        upi_reference: order.paymentResult?.upi_reference,
        upi_screenshot: order.paymentResult?.upi_screenshot,
        status: order.paymentResult?.status,
        method: order.paymentResult?.method,
        provider: order.paymentResult?.provider,
        qr_source: order.paymentResult?.qr_source
      }),
      itemsPrice: Number(order.itemsPrice || 0),
      shippingPrice: Number(order.shippingPrice || 0),
      taxPrice: Number(order.taxPrice || 0),
      discount: Number(order.discount || 0),
      totalPrice: Number(order.totalPrice || 0),
      couponUsed: mapId(idMaps.coupons, order.couponUsed),
      isPaid: Boolean(order.isPaid),
      paidAt: toDate(order.paidAt),
      emailNotification: order.emailNotification
        ? normalizeEmailNotification(order.emailNotification)
        : undefined,
      orderStatus: order.orderStatus || (order.isPaid ? 'confirmed' : 'pending'),
      deliveredAt: toDate(order.deliveredAt),
      createdAt: toDate(order.createdAt),
      updatedAt: toDate(order.updatedAt)
    })
  );

  const cartDocs = (data.carts || []).map((cart) =>
    omitUndefined({
      _id: mapId(idMaps.carts, cart._id),
      user: mapId(idMaps.users, cart.user),
      items: Array.isArray(cart.items)
        ? cart.items.map((item) =>
            omitUndefined({
              product: mapId(idMaps.products, item.product),
              quantity: Number(item.quantity || 0),
              size: item.size,
              color: item.color,
              price: Number(item.price || 0)
            })
          )
        : [],
      totalAmount: Number(cart.totalAmount || 0),
      createdAt: toDate(cart.createdAt),
      updatedAt: toDate(cart.updatedAt)
    })
  );

  const wishlistDocs = (data.wishlists || []).map((wishlist) =>
    omitUndefined({
      _id: mapId(idMaps.wishlists, wishlist._id),
      user: mapId(idMaps.users, wishlist.user),
      products: Array.isArray(wishlist.products)
        ? wishlist.products.map((value) => mapId(idMaps.products, value)).filter(Boolean)
        : [],
      createdAt: toDate(wishlist.createdAt),
      updatedAt: toDate(wishlist.updatedAt)
    })
  );

  const reviewDocs = (data.reviews || []).map((review) =>
    omitUndefined({
      _id: mapId(idMaps.reviews, review._id),
      product: mapId(idMaps.products, review.product),
      user: mapId(idMaps.users, review.user),
      rating: Number(review.rating || 0),
      title: review.title,
      comment: review.comment,
      isApproved: Boolean(review.isApproved),
      isVerifiedPurchase: Boolean(review.isVerifiedPurchase),
      createdAt: toDate(review.createdAt),
      updatedAt: toDate(review.updatedAt)
    })
  );

  const auditLogDocs = (data.auditLogs || []).map((log) =>
    omitUndefined({
      _id: mapId(idMaps.auditLogs, log._id),
      actor: mapId(idMaps.users, log.actorId),
      actorEmail: log.actorEmail,
      action: log.action,
      targetType: log.targetType,
      targetId: String(log.targetId || ''),
      details: log.details,
      createdAt: toDate(log.createdAt),
      updatedAt: toDate(log.updatedAt)
    })
  );

  const returnRequestDocs = (data.returnRequests || []).map((request) =>
    omitUndefined({
      _id: mapId(idMaps.returnRequests, request._id),
      requestNumber: request.requestNumber,
      orderNumber: request.orderNumber,
      requestType: request.requestType,
      reason: request.reason,
      replacementPreference: request.replacementPreference,
      details: request.details,
      conditionConfirmed: Boolean(request.conditionConfirmed),
      status: request.status || 'submitted',
      supportEmail: request.supportEmail,
      notificationSent: Boolean(request.notificationSent),
      createdAt: toDate(request.createdAt),
      updatedAt: toDate(request.updatedAt)
    })
  );

  return {
    categoryDocs,
    userDocs,
    productDocs,
    orderDocs,
    cartDocs,
    wishlistDocs,
    reviewDocs,
    couponDocs,
    auditLogDocs,
    returnRequestDocs
  };
};

const clearCollections = async () => {
  await Promise.all([
    Order.deleteMany({}),
    Cart.deleteMany({}),
    Wishlist.deleteMany({}),
    Review.deleteMany({}),
    AuditLog.deleteMany({}),
    ReturnRequest.deleteMany({}),
    Coupon.deleteMany({}),
    Product.deleteMany({}),
    Category.deleteMany({}),
    User.deleteMany({})
  ]);
};

const insertDocuments = async (documents) => {
  if (documents.categoryDocs.length) {
    await Category.collection.insertMany(documents.categoryDocs);
  }
  if (documents.userDocs.length) {
    await User.collection.insertMany(documents.userDocs);
  }
  if (documents.productDocs.length) {
    await Product.collection.insertMany(documents.productDocs);
  }
  if (documents.couponDocs.length) {
    await Coupon.collection.insertMany(documents.couponDocs);
  }
  if (documents.orderDocs.length) {
    await Order.collection.insertMany(documents.orderDocs);
  }
  if (documents.cartDocs.length) {
    await Cart.collection.insertMany(documents.cartDocs);
  }
  if (documents.wishlistDocs.length) {
    await Wishlist.collection.insertMany(documents.wishlistDocs);
  }
  if (documents.reviewDocs.length) {
    await Review.collection.insertMany(documents.reviewDocs);
  }
  if (documents.auditLogDocs.length) {
    await AuditLog.collection.insertMany(documents.auditLogDocs);
  }
  if (documents.returnRequestDocs.length) {
    await ReturnRequest.collection.insertMany(documents.returnRequestDocs);
  }
};

const printSummary = async () => {
  const summary = {
    users: await User.countDocuments(),
    categories: await Category.countDocuments(),
    products: await Product.countDocuments(),
    coupons: await Coupon.countDocuments(),
    orders: await Order.countDocuments(),
    carts: await Cart.countDocuments(),
    wishlists: await Wishlist.countDocuments(),
    reviews: await Review.countDocuments(),
    auditLogs: await AuditLog.countDocuments(),
    returnRequests: await ReturnRequest.countDocuments()
  };

  console.log('MongoDB import summary:');
  console.table(summary);
};

const run = async () => {
  const connectionString = buildMongoConnectionString();

  if (!connectionString) {
    throw new Error(
      'MongoDB Atlas credentials are missing. Set MONGO_URL or MONGO_CLUSTER_URL, MONGO_USERNAME, and MONGO_PASSWORD in backend/.env.'
    );
  }

  const data = readMockDb();
  const documents = buildDocuments(data);

  await mongoose.connect(connectionString, {
    serverSelectionTimeoutMS: 10000
  });

  console.log(`Connected to MongoDB: ${mongoose.connection.name}`);
  console.log('Clearing existing collections...');
  await clearCollections();

  console.log('Importing mock data into MongoDB Atlas...');
  await insertDocuments(documents);
  await printSummary();

  console.log('Mock database migration completed successfully.');
};

run()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
