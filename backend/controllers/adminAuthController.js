const User = require('../models/User');
const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { sendEmail } = require('../utils/email');

const buildResetUrl = (token) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  return `${frontendUrl}/admin/reset-password/${token}`;
};

exports.adminForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    if (useMockDb()) {
      MockDB.ensureSeedData();
      const user = await MockDB.findOne('users', { email });

      if (!user || user.role !== 'admin') {
        return res.status(404).json({ message: 'Admin account not found' });
      }

      if (user.isActive === false) {
        return res.status(403).json({ message: 'Admin account is deactivated' });
      }

      const resetToken = crypto.randomBytes(32).toString('hex');
      const resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
      const resetPasswordExpire = Date.now() + 30 * 60 * 1000;

      await MockDB.findByIdAndUpdate('users', user._id, {
        resetPasswordToken,
        resetPasswordExpire
      });

      return res.json({
        message: 'Password reset initiated for admin account',
        resetToken
      });
    }

    const adminUser = await User.findOne({ email, role: 'admin' });

    if (!adminUser) {
      return res.status(404).json({ message: 'Admin account not found' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    adminUser.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    adminUser.resetPasswordExpire = Date.now() + 30 * 60 * 1000;

    await adminUser.save();

    const resetUrl = buildResetUrl(resetToken);
    const message = `You requested an admin password reset. Use the link below:\n\n${resetUrl}\n\nThis link expires in 30 minutes.`;

    try {
      await sendEmail({
        to: adminUser.email,
        subject: 'Elite Fashion Admin Password Reset',
        text: message
      });

      res.json({ message: 'Password reset email sent successfully' });
    } catch (error) {
      adminUser.resetPasswordToken = undefined;
      adminUser.resetPasswordExpire = undefined;
      await adminUser.save();
      return res.status(500).json({ message: 'Email could not be sent' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.adminResetPassword = async (req, res) => {
  try {
    const resetPasswordToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const { password } = req.body;

    if (!password) {
      return res.status(400).json({ message: 'Password is required' });
    }

    if (useMockDb()) {
      MockDB.ensureSeedData();
      const users = await MockDB.find('users');
      const adminUser = users.find(
        (user) =>
          user.role === 'admin' &&
          user.resetPasswordToken === resetPasswordToken &&
          user.resetPasswordExpire &&
          new Date(user.resetPasswordExpire) > new Date()
      );

      if (!adminUser) {
        return res.status(400).json({ message: 'Invalid or expired reset token' });
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      await MockDB.findByIdAndUpdate('users', adminUser._id, {
        password: hashedPassword,
        resetPasswordToken: undefined,
        resetPasswordExpire: undefined
      });

      return res.json({ message: 'Admin password reset successful' });
    }

    const adminUser = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
      role: 'admin'
    });

    if (!adminUser) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    adminUser.password = password;
    adminUser.resetPasswordToken = undefined;
    adminUser.resetPasswordExpire = undefined;

    await adminUser.save();

    res.json({ message: 'Admin password reset successful' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
