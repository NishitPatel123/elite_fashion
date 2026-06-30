const jwt = require('jsonwebtoken');
const User = require('../models/User');
const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');

const protect = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authorized, no token' });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret');

      if (useMockDb()) {
        MockDB.ensureSeedData();
        const user = await MockDB.findOne('users', { _id: decoded.id });
        if (!user) {
          return res.status(401).json({ message: 'User not found' });
        }
        const { password, ...safeUser } = user;
        req.user = safeUser;
        return next();
      }

      req.user = await User.findById(decoded.id).select('-password');
      
      if (!req.user) {
        return res.status(401).json({ message: 'User not found' });
      }
      
      next();
    } catch (error) {
      return res.status(401).json({ message: 'Not authorized, token failed' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error in auth middleware' });
  }
};

const admin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({ message: 'Not authorized as admin' });
  }
};

module.exports = { protect, admin };
