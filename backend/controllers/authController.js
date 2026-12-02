const User = require('../models/User');
const Admin = require('../models/Admin');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const { validationResult } = require('express-validator');
const crypto = require('crypto');
const nodemailer = require('nodemailer');

// Helper to build a safe user payload for responses
const userPayload = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  mobile: user.mobile,
  profileImage: user.profileImage
});

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, email, mobile, password } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { mobile }] });
    if (existingUser) {
      const message = existingUser.email === email
        ? 'Email already registered'
        : 'Mobile number already registered';
      return res.status(400).json({ success: false, message });
    }

    // Create new user (password hashed by pre-save hook)
    const user = await User.create({
      name,
      email,
      mobile,
      password
    });

    // Create cart and wishlist for user (best effort — don't fail registration on these)
    await Promise.all([
      Cart.create({ user: user._id }).catch(err => console.error('Cart creation failed:', err.message)),
      Wishlist.create({ user: user._id }).catch(err => console.error('Wishlist creation failed:', err.message))
    ]);

    // Log user in via session
    req.session.userId = user._id.toString();

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      user: userPayload(user)
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, mobile, password } = req.body;

    if (!email && !mobile) {
      return res.status(400).json({
        success: false,
        message: 'Email or mobile number is required'
      });
    }

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required'
      });
    }

    // Find user
    const user = await User.findOne({
      $or: [{ email: email ? email.toLowerCase() : undefined }, { mobile }]
    }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated. Please contact support.'
      });
    }

    // Check password
    const isPasswordMatch = await user.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Log user in via session
    req.session.userId = user._id.toString();

    res.json({
      success: true,
      message: 'Login successful',
      user: userPayload(user)
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/auth/admin/login
// @desc    Login admin
// @access  Public
exports.adminLogin = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    // Find admin
    const admin = await Admin.findOne({ email: email.toLowerCase() }).select('+password');

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Check if admin is active
    if (!admin.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated. Please contact support.'
      });
    }

    // Check password
    const isPasswordMatch = await admin.comparePassword(password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Update last login
    admin.lastLogin = new Date();
    await admin.save();

    // Regenerate the session on privilege elevation to prevent session fixation.
    req.session.regenerate((sessionError) => {
      if (sessionError) return next(sessionError);
      req.session.adminId = admin._id.toString();
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        res.json({
          success: true,
          message: 'Login successful',
          admin: {
            id: admin._id,
            name: admin.name,
            email: admin.email,
            role: admin.role
          }
        });
      });
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/auth/forgot-password
// @desc    Send a single-use password reset link to a registered user's email
exports.forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    const user = await User.findOne({ email, isActive: true });
    // Do not disclose whether an account exists.
    const generic = 'If an active account exists for this email, a password reset link has been sent.';
    if (!user) return res.json({ success: true, message: generic });

    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = Number(process.env.SMTP_PORT || 587);
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if (!smtpHost || !smtpUser || !smtpPass) {
      return res.status(503).json({ success: false, message: 'Password reset email is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER and SMTP_PASS in .env, then restart the server.' });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.passwordResetExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const baseUrl = (process.env.FRONTEND_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      auth: { user: smtpUser, pass: smtpPass }
    });
    await transporter.sendMail({
      from: process.env.SMTP_FROM || smtpUser,
      to: user.email,
      subject: 'Reset your MedCare password',
      text: `We received a request to reset your MedCare password. Open this link within 15 minutes: ${resetUrl}\n\nIf you did not request this, ignore this email.`,
      html: `<p>We received a request to reset your MedCare password.</p><p><a href="${resetUrl}">Reset my password</a></p><p>This link expires in 15 minutes and can only be used once. If you did not request this, ignore this email.</p>`
    });
    return res.json({ success: true, message: generic });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/auth/reset-password
exports.resetPassword = async (req, res, next) => {
  try {
    const token = String(req.body.token || '');
    const password = String(req.body.password || '');
    if (!token || password.length < 6) {
      return res.status(400).json({ success: false, message: 'A valid reset token and a password of at least 6 characters are required.' });
    }
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
      isActive: true
    }).select('+password +passwordResetToken +passwordResetExpires');
    if (!user) return res.status(400).json({ success: false, message: 'This password reset link is invalid or has expired. Request a new one.' });

    user.password = password;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    return res.json({ success: true, message: 'Password updated successfully. Please sign in with your new password.' });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/auth/logout
// @desc    Logout user or admin (destroys session)
// @access  Public (session check inside)
exports.logout = (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('connect.sid');
    res.json({
      success: true,
      message: 'Logout successful'
    });
  });
};

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = req.user; // already loaded by isAuthenticated

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        mobile: user.mobile,
        profileImage: user.profileImage,
        addresses: user.addresses
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/auth/admin/me
// @desc    Get current admin
// @access  Private (Admin)
exports.getAdminMe = async (req, res, next) => {
  try {
    const admin = req.admin; // already loaded by isAdminAuthenticated

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    res.json({
      success: true,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        permissions: admin.permissions
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/auth/check-auth
// @desc    Check if user is authenticated (session)
// @access  Private
exports.checkAuth = async (req, res, next) => {
  try {
    const user = req.user; // loaded by isAuthenticated

    res.json({
      success: true,
      isAuthenticated: true,
      user: userPayload(user)
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/auth/admin/check-auth
// @desc    Check if admin is authenticated (session)
// @access  Private (Admin)
exports.checkAdminAuth = async (req, res, next) => {
  try {
    const admin = req.admin; // loaded by isAdminAuthenticated

    res.json({
      success: true,
      isAuthenticated: true,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role
      }
    });
  } catch (error) {
    next(error);
  }
};
