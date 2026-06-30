const express = require('express');
const cors = require('cors');
const path = require('path');
const { loadEnv } = require('./config/env');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');
const { verifyEmailConfiguration } = require('./utils/email');

loadEnv();

const app = express();

connectDB();

const frontendOrigin = process.env.FRONTEND_URL;

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }

    if (frontendOrigin) {
      return callback(null, origin === frontendOrigin);
    }

    return callback(null, true);
  },
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'ELITE FASHION API is running' });
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/returns', require('./routes/returnRequestRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/coupons', require('./routes/couponRoutes'));
app.use('/api/admin/auth', require('./routes/adminAuthRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));

app.use(errorHandler);

const PORT = process.env.PORT || 8001;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Elite Fashion API running on port ${PORT}`);

  verifyEmailConfiguration()
    .then((result) => {
      if (result.ok) {
        console.log(`[email] ${result.message}`);
        return;
      }

      const details = result.details ? ` ${result.details}` : '';
      console.warn(`[email] ${result.message}${details}`);
      console.warn(
        '[email] Update the real values in backend/.env and restart the backend. backend/env-config.txt is only a reference file.'
      );
    })
    .catch((error) => {
      console.warn('[email] Failed to run startup email verification.', error);
    });
});
