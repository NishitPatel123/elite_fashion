const User = require('../models/User');
const MockDB = require('../utils/mockDB');
const { useMockDb } = require('../utils/dbMode');
const { loadEnv } = require('../config/env');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { sendEmail, sendOtpEmail } = require('../utils/email');

loadEnv();

const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_DEV_FALLBACK_ENABLED = ['true', '1', 'yes'].includes(
  String(process.env.ALLOW_OTP_SCREEN_FALLBACK || '').trim().toLowerCase()
);
const LOGIN_OTP_CHALLENGE_TTL = '10m';

const OTP_PURPOSES = {
  EMAIL_VERIFICATION: 'email_verification',
  LOGIN: 'login'
};

const getJwtSecret = () => process.env.JWT_SECRET || 'default-secret';

const generateToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: '30d'
  });
};

const buildDirectLoginResponse = ({ user, usingMock, message = 'Login successful' }) => ({
  message,
  token: generateToken(user._id),
  user: sanitizeUser(usingMock ? user : user.toObject())
});

const generateLoginChallengeToken = ({ id, email }) => {
  return jwt.sign(
    {
      id,
      email,
      purpose: 'login_otp'
    },
    getJwtSecret(),
    {
      expiresIn: LOGIN_OTP_CHALLENGE_TTL
    }
  );
};

const verifyLoginChallengeToken = ({ token, email }) => {
  if (!token) return null;

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (decoded.purpose !== 'login_otp') {
      return null;
    }

    if (
      email &&
      String(decoded.email || '').trim().toLowerCase() !== String(email).trim().toLowerCase()
    ) {
      return null;
    }

    return decoded;
  } catch (error) {
    return null;
  }
};

const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

const hashOtp = (otp) =>
  crypto
    .createHash('sha256')
    .update(String(otp))
    .digest('hex');

const buildOtpPayload = () => {
  const otp = generateOtp();
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  return { otp, otpHash, expiresAt };
};

const getOtpFieldNames = (purpose) => {
  if (purpose === OTP_PURPOSES.LOGIN) {
    return {
      hash: 'loginOtpHash',
      expires: 'loginOtpExpires',
      lastSent: 'loginOtpLastSentAt'
    };
  }

  return {
    hash: 'emailOtpHash',
    expires: 'emailOtpExpires',
    lastSent: 'emailOtpLastSentAt'
  };
};

const getOtpValues = (user, purpose) => {
  const fields = getOtpFieldNames(purpose);
  return {
    hash: user?.[fields.hash],
    expires: user?.[fields.expires],
    lastSent: user?.[fields.lastSent]
  };
};

const isOtpExpired = (expiresAt) => {
  if (!expiresAt) return true;
  const parsed = new Date(expiresAt).getTime();
  return Number.isNaN(parsed) || parsed < Date.now();
};

const isWithinCooldown = (lastSentAt) => {
  if (!lastSentAt) return false;
  const last = new Date(lastSentAt).getTime();
  return Number.isNaN(last) ? false : Date.now() - last < OTP_RESEND_COOLDOWN_MS;
};

const getOtpFallbackMessage = (error) => {
  if (error?.code === 'EMAIL_AUTH_FAILED') {
    return 'OTP email could not be sent because the server email account was rejected.';
  }

  if (error?.code === 'EMAIL_CONFIG_MISSING') {
    return 'OTP email is not configured on the server.';
  }

  if (error?.code === 'EMAIL_CONNECTION_FAILED') {
    return 'OTP email could not be delivered because the server could not reach the email provider.';
  }

  return 'Email delivery failed.';
};

const dispatchOtp = async ({ email, otp, expiresAt, purpose }) => {
  try {
    await sendOtpEmail({ email, otp, expiresAt, purpose });
    return {
      deliveryMode: 'email',
      otpSent: true,
      devOtp: null,
      message: null,
      deliveryErrorCode: null
    };
  } catch (error) {
    console.error('OTP email delivery failed:', error);

    if (!OTP_DEV_FALLBACK_ENABLED) {
      throw error;
    }

    return {
      deliveryMode: 'dev_fallback',
      otpSent: false,
      devOtp: otp,
      message: getOtpFallbackMessage(error),
      deliveryErrorCode: error?.code || 'EMAIL_DELIVERY_FAILED'
    };
  }
};

const updateOtpState = async ({ user, purpose, otpHash, expiresAt, lastSentAt, isMockUser }) => {
  const fields = getOtpFieldNames(purpose);

  if (isMockUser) {
    return MockDB.findByIdAndUpdate('users', user._id, {
      [fields.hash]: otpHash || null,
      [fields.expires]: expiresAt ? expiresAt.toISOString() : null,
      [fields.lastSent]: lastSentAt ? lastSentAt.toISOString() : null
    });
  }

  user[fields.hash] = otpHash || undefined;
  user[fields.expires] = expiresAt || undefined;
  user[fields.lastSent] = lastSentAt || undefined;
  await user.save();
  return user;
};

const ensureOtpChallenge = async ({ user, email, isMockUser, purpose }) => {
  const existingOtp = getOtpValues(user, purpose);
  const hasActiveOtp = Boolean(existingOtp.hash) && !isOtpExpired(existingOtp.expires);

  if (hasActiveOtp && isWithinCooldown(existingOtp.lastSent)) {
    return {
      otpSent: false,
      deliveryMode: 'email',
      devOtp: null,
      message: null
    };
  }

  const { otp, otpHash, expiresAt } = buildOtpPayload();
  await updateOtpState({
    user,
    purpose,
    otpHash,
    expiresAt,
    lastSentAt: new Date(),
    isMockUser
  });

  return dispatchOtp({ email, otp, expiresAt, purpose });
};

const clearOtpState = async ({ user, purpose, isMockUser }) => {
  return updateOtpState({
    user,
    purpose,
    otpHash: null,
    expiresAt: null,
    lastSentAt: null,
    isMockUser
  });
};

const sanitizeUser = (user) => {
  if (!user) return null;

  const {
    password,
    emailOtpHash,
    emailOtpExpires,
    emailOtpLastSentAt,
    loginOtpHash,
    loginOtpExpires,
    loginOtpLastSentAt,
    ...safe
  } = user;

  return safe;
};

const getDefaultOtpMessage = ({ purpose, otpSent, isNewAccount = false }) => {
  if (purpose === OTP_PURPOSES.LOGIN) {
    return otpSent
      ? 'Login OTP sent to your email. Enter it to complete sign in.'
      : 'Use the OTP already sent to your email to complete sign in.';
  }

  if (isNewAccount) {
    return otpSent
      ? 'Registration successful. OTP sent to your email.'
      : 'Registration successful. Use the OTP already sent to your email.';
  }

  return otpSent
    ? 'Verification OTP sent to your email.'
    : 'Use the OTP already sent to your email to verify your account.';
};

const buildOtpChallengeResponse = ({
  email,
  otpDispatch,
  purpose,
  challengeToken,
  message,
  isNewAccount = false
}) => ({
  message: message || otpDispatch.message || getDefaultOtpMessage({
    purpose,
    otpSent: otpDispatch.otpSent,
    isNewAccount
  }),
  requiresOtp: true,
  requiresVerification: purpose === OTP_PURPOSES.EMAIL_VERIFICATION,
  requiresLoginOtp: purpose === OTP_PURPOSES.LOGIN,
  otpPurpose: purpose,
  email,
  otpSent: otpDispatch.otpSent,
  deliveryMode: otpDispatch.deliveryMode,
  devOtp: otpDispatch.devOtp,
  deliveryErrorCode: otpDispatch.deliveryErrorCode,
  ...(challengeToken ? { challengeToken } : {})
});

const loadMockUserByEmail = async (email) => {
  MockDB.ensureSeedData();
  return MockDB.findOne('users', { email });
};

const loadLiveUserByEmail = async (email) => User.findOne({ email });

const verifyOtpValue = ({ user, otp, purpose }) => {
  const expectedHash = getOtpValues(user, purpose).hash;
  return Boolean(expectedHash) && hashOtp(otp) === expectedHash;
};

exports.register = async (req, res) => {
  try {
    MockDB.ensureSeedData();
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const usingMock = useMockDb();

    if (usingMock) {
      const existing = await loadMockUserByEmail(normalizedEmail);

      if (existing && existing.isVerified) {
        return res.status(400).json({ message: 'User already exists with this email' });
      }

      if (existing && !existing.isVerified) {
        const otpDispatch = await ensureOtpChallenge({
          user: existing,
          email: normalizedEmail,
          isMockUser: true,
          purpose: OTP_PURPOSES.EMAIL_VERIFICATION
        });

        return res.status(200).json(
          buildOtpChallengeResponse({
            email: normalizedEmail,
            otpDispatch,
            purpose: OTP_PURPOSES.EMAIL_VERIFICATION
          })
        );
      }

      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const user = await MockDB.create('users', {
        name,
        email: normalizedEmail,
        password: hashedPassword,
        phone,
        role: 'user',
        isActive: true,
        isVerified: false
      });

      const otpDispatch = await ensureOtpChallenge({
        user,
        email: normalizedEmail,
        isMockUser: true,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION
      });

      return res.status(201).json(
        buildOtpChallengeResponse({
          email: normalizedEmail,
          otpDispatch,
          purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
          isNewAccount: true
        })
      );
    }

    let user = await loadLiveUserByEmail(normalizedEmail);

    if (user && user.isVerified) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    if (user && !user.isVerified) {
      const otpDispatch = await ensureOtpChallenge({
        user,
        email: normalizedEmail,
        isMockUser: false,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION
      });

      return res.status(200).json(
        buildOtpChallengeResponse({
          email: normalizedEmail,
          otpDispatch,
          purpose: OTP_PURPOSES.EMAIL_VERIFICATION
        })
      );
    }

    user = await User.create({
      name,
      email: normalizedEmail,
      password,
      phone,
      isVerified: false
    });

    const otpDispatch = await ensureOtpChallenge({
      user,
      email: normalizedEmail,
      isMockUser: false,
      purpose: OTP_PURPOSES.EMAIL_VERIFICATION
    });

    res.status(201).json(
      buildOtpChallengeResponse({
        email: normalizedEmail,
        otpDispatch,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
        isNewAccount: true
      })
    );
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: error.message });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp, purpose = OTP_PURPOSES.EMAIL_VERIFICATION, challengeToken } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const usingMock = useMockDb();

    if (purpose === OTP_PURPOSES.LOGIN) {
      const decodedChallenge = verifyLoginChallengeToken({
        token: challengeToken,
        email: normalizedEmail
      });

      if (!decodedChallenge) {
        return res.status(401).json({ message: 'Login session expired. Please sign in again.' });
      }

      const user = usingMock
        ? await loadMockUserByEmail(normalizedEmail)
        : await loadLiveUserByEmail(normalizedEmail);

      if (!user) {
        return res.status(404).json({ message: 'User not found with this email' });
      }

      if (String(user._id) !== String(decodedChallenge.id)) {
        return res.status(401).json({ message: 'Login session expired. Please sign in again.' });
      }

      if (user.isActive !== undefined && !user.isActive) {
        return res.status(403).json({ message: 'Account is deactivated' });
      }

      if (!user.isVerified) {
        return res.status(403).json({ message: 'Please verify your email before signing in.' });
      }

      const otpState = getOtpValues(user, OTP_PURPOSES.LOGIN);

      if (!otpState.hash || !otpState.expires) {
        return res.status(400).json({ message: 'OTP not found. Please sign in again.' });
      }

      if (isOtpExpired(otpState.expires)) {
        return res.status(400).json({ message: 'OTP expired. Please sign in again.' });
      }

      if (!verifyOtpValue({ user, otp, purpose: OTP_PURPOSES.LOGIN })) {
        return res.status(400).json({ message: 'Invalid OTP' });
      }

      const updatedUser = await clearOtpState({
        user,
        purpose: OTP_PURPOSES.LOGIN,
        isMockUser: usingMock
      });

      const token = generateToken(user._id);
      return res.json({
        message: 'Login successful',
        token,
        user: sanitizeUser(
          usingMock ? updatedUser : updatedUser.toObject()
        )
      });
    }

    if (usingMock) {
      const user = await loadMockUserByEmail(normalizedEmail);

      if (!user) {
        return res.status(404).json({ message: 'User not found with this email' });
      }

      if (user.isVerified) {
        const token = generateToken(user._id);
        return res.json({
          message: 'Email already verified',
          token,
          user: sanitizeUser(user)
        });
      }

      const otpState = getOtpValues(user, OTP_PURPOSES.EMAIL_VERIFICATION);
      if (!otpState.hash || !otpState.expires) {
        return res.status(400).json({ message: 'OTP not found. Please request a new OTP.' });
      }

      if (isOtpExpired(otpState.expires)) {
        return res.status(400).json({ message: 'OTP expired. Please request a new OTP.' });
      }

      if (!verifyOtpValue({ user, otp, purpose: OTP_PURPOSES.EMAIL_VERIFICATION })) {
        return res.status(400).json({ message: 'Invalid OTP' });
      }

      const updated = await MockDB.findByIdAndUpdate('users', user._id, {
        isVerified: true
      });
      const cleaned = await clearOtpState({
        user: updated,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
        isMockUser: true
      });

      const token = generateToken(user._id);
      return res.json({
        message: 'Email verified successfully',
        token,
        user: sanitizeUser(cleaned)
      });
    }

    const user = await loadLiveUserByEmail(normalizedEmail);

    if (!user) {
      return res.status(404).json({ message: 'User not found with this email' });
    }

    if (user.isVerified) {
      const token = generateToken(user._id);
      return res.json({
        message: 'Email already verified',
        token,
        user: sanitizeUser(user.toObject())
      });
    }

    const otpState = getOtpValues(user, OTP_PURPOSES.EMAIL_VERIFICATION);
    if (!otpState.hash || !otpState.expires) {
      return res.status(400).json({ message: 'OTP not found. Please request a new OTP.' });
    }

    if (isOtpExpired(otpState.expires)) {
      return res.status(400).json({ message: 'OTP expired. Please request a new OTP.' });
    }

    if (!verifyOtpValue({ user, otp, purpose: OTP_PURPOSES.EMAIL_VERIFICATION })) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    user.isVerified = true;
    await user.save();
    const cleaned = await clearOtpState({
      user,
      purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
      isMockUser: false
    });

    const token = generateToken(user._id);
    res.json({
      message: 'Email verified successfully',
      token,
      user: sanitizeUser(cleaned.toObject())
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.resendOtp = async (req, res) => {
  try {
    const { email, purpose = OTP_PURPOSES.EMAIL_VERIFICATION, challengeToken } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const usingMock = useMockDb();

    if (purpose === OTP_PURPOSES.LOGIN) {
      const decodedChallenge = verifyLoginChallengeToken({
        token: challengeToken,
        email: normalizedEmail
      });

      if (!decodedChallenge) {
        return res.status(401).json({ message: 'Login session expired. Please sign in again.' });
      }

      const user = usingMock
        ? await loadMockUserByEmail(normalizedEmail)
        : await loadLiveUserByEmail(normalizedEmail);

      if (!user) {
        return res.status(404).json({ message: 'User not found with this email' });
      }

      if (String(user._id) !== String(decodedChallenge.id)) {
        return res.status(401).json({ message: 'Login session expired. Please sign in again.' });
      }

      if (!user.isVerified) {
        return res.status(400).json({ message: 'Please verify your email first.' });
      }

      if (isWithinCooldown(getOtpValues(user, OTP_PURPOSES.LOGIN).lastSent)) {
        return res.status(429).json({ message: 'Please wait before requesting another OTP' });
      }

      const otpDispatch = await ensureOtpChallenge({
        user,
        email: normalizedEmail,
        isMockUser: usingMock,
        purpose: OTP_PURPOSES.LOGIN
      });

      const nextChallengeToken = generateLoginChallengeToken({
        id: user._id,
        email: normalizedEmail
      });

      return res.json(
        buildOtpChallengeResponse({
          email: normalizedEmail,
          otpDispatch,
          purpose: OTP_PURPOSES.LOGIN,
          challengeToken: nextChallengeToken,
          message: otpDispatch.message || 'Login OTP resent successfully'
        })
      );
    }

    if (usingMock) {
      const user = await loadMockUserByEmail(normalizedEmail);

      if (!user) {
        return res.status(404).json({ message: 'User not found with this email' });
      }

      if (user.isVerified) {
        return res.status(400).json({ message: 'Email is already verified' });
      }

      if (isWithinCooldown(getOtpValues(user, OTP_PURPOSES.EMAIL_VERIFICATION).lastSent)) {
        return res.status(429).json({ message: 'Please wait before requesting another OTP' });
      }

      const otpDispatch = await ensureOtpChallenge({
        user,
        email: normalizedEmail,
        isMockUser: true,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION
      });

      return res.json(
        buildOtpChallengeResponse({
          email: normalizedEmail,
          otpDispatch,
          purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
          message: otpDispatch.message || 'OTP resent successfully'
        })
      );
    }

    const user = await loadLiveUserByEmail(normalizedEmail);

    if (!user) {
      return res.status(404).json({ message: 'User not found with this email' });
    }

    if (user.isVerified) {
      return res.status(400).json({ message: 'Email is already verified' });
    }

    if (isWithinCooldown(getOtpValues(user, OTP_PURPOSES.EMAIL_VERIFICATION).lastSent)) {
      return res.status(429).json({ message: 'Please wait before requesting another OTP' });
    }

    const otpDispatch = await ensureOtpChallenge({
      user,
      email: normalizedEmail,
      isMockUser: false,
      purpose: OTP_PURPOSES.EMAIL_VERIFICATION
    });

    res.json(
      buildOtpChallengeResponse({
        email: normalizedEmail,
        otpDispatch,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
        message: otpDispatch.message || 'OTP resent successfully'
      })
    );
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    MockDB.ensureSeedData();
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const usingMock = useMockDb();

    if (usingMock) {
      const user = await loadMockUserByEmail(normalizedEmail);

      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      if (user.isActive !== undefined && !user.isActive) {
        return res.status(403).json({ message: 'Account is deactivated' });
      }

      const isPasswordMatch = await bcrypt.compare(password, user.password);

      if (!isPasswordMatch) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      if (user.role === 'admin') {
        return res.status(200).json(
          buildDirectLoginResponse({
            user,
            usingMock: true
          })
        );
      }

      if (!user.isVerified) {
        const otpDispatch = await ensureOtpChallenge({
          user,
          email: normalizedEmail,
          isMockUser: true,
          purpose: OTP_PURPOSES.EMAIL_VERIFICATION
        });

        return res.status(403).json(
          buildOtpChallengeResponse({
            email: normalizedEmail,
            otpDispatch,
            purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
            message: otpDispatch.message || getDefaultOtpMessage({
              purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
              otpSent: otpDispatch.otpSent
            })
          })
        );
      }

      const otpDispatch = await ensureOtpChallenge({
        user,
        email: normalizedEmail,
        isMockUser: true,
        purpose: OTP_PURPOSES.LOGIN
      });

      const challengeToken = generateLoginChallengeToken({
        id: user._id,
        email: normalizedEmail
      });

      return res.status(200).json(
        buildOtpChallengeResponse({
          email: normalizedEmail,
          otpDispatch,
          purpose: OTP_PURPOSES.LOGIN,
          challengeToken
        })
      );
    }

    const user = await loadLiveUserByEmail(normalizedEmail);

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.isActive !== undefined && !user.isActive) {
      return res.status(403).json({ message: 'Account is deactivated' });
    }

    const isPasswordMatch = await user.matchPassword(password);

    if (!isPasswordMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.role === 'admin') {
      return res.status(200).json(
        buildDirectLoginResponse({
          user,
          usingMock: false
        })
      );
    }

    if (!user.isVerified) {
      const otpDispatch = await ensureOtpChallenge({
        user,
        email: normalizedEmail,
        isMockUser: false,
        purpose: OTP_PURPOSES.EMAIL_VERIFICATION
      });

      return res.status(403).json(
        buildOtpChallengeResponse({
          email: normalizedEmail,
          otpDispatch,
          purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
          message: otpDispatch.message || getDefaultOtpMessage({
            purpose: OTP_PURPOSES.EMAIL_VERIFICATION,
            otpSent: otpDispatch.otpSent
          })
        })
      );
    }

    const otpDispatch = await ensureOtpChallenge({
      user,
      email: normalizedEmail,
      isMockUser: false,
      purpose: OTP_PURPOSES.LOGIN
    });

    const challengeToken = generateLoginChallengeToken({
      id: user._id,
      email: normalizedEmail
    });

    res.status(200).json(
      buildOtpChallengeResponse({
        email: normalizedEmail,
        otpDispatch,
        purpose: OTP_PURPOSES.LOGIN,
        challengeToken
      })
    );
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: error.message });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({ message: 'User not found with this email' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.resetPasswordExpire = Date.now() + 30 * 60 * 1000;

    await user.save();

    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    const message = `You requested a password reset. Please click the link below to reset your password:\n\n${resetUrl}\n\nThis link will expire in 30 minutes.`;

    try {
      await sendEmail({
        to: user.email,
        subject: 'Password Reset Request - Elite Fashion',
        text: message
      });

      res.json({ message: 'Password reset email sent successfully' });
    } catch (error) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();
      return res.status(500).json({ message: 'Email could not be sent' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const resetPasswordToken = crypto.createHash('sha256').update(req.params.token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    const token = generateToken(user._id);

    res.json({
      message: 'Password reset successful',
      token
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getProfile = async (req, res) => {
  try {
    if (useMockDb()) {
      MockDB.ensureSeedData();
      const user = await MockDB.findOne('users', { _id: req.user._id });
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }
      const safeUser = sanitizeUser(user);
      return res.json(safeUser);
    }

    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
