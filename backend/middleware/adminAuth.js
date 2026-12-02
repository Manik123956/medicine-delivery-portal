const Admin = require('../models/Admin');
const { validationResult } = require('express-validator');

// Admin authentication middleware (session-based)
// Expects req.session.adminId to be set by authController on admin login.
exports.isAdminAuthenticated = async (req, res, next) => {
  try {
    if (!req.session || !req.session.adminId) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Please log in as admin.'
      });
    }

    // Get admin from database
    const admin = await Admin.findById(req.session.adminId).select('-password');

    if (!admin || !admin.isActive) {
      req.session.destroy(() => {});
      return res.status(401).json({
        success: false,
        message: 'Session expired or admin account inactive. Please log in again.'
      });
    }

    // Add admin to request object
    req.admin = admin;
    next();
  } catch (error) {
    console.error('Admin authentication error:', error);
    return res.status(500).json({
      success: false,
      message: 'Admin authentication error.'
    });
  }
};

// Check admin permissions
exports.checkPermission = (permission) => {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    // Super admin has all permissions
    if (req.admin.role === 'super_admin') {
      return next();
    }

    // Check if admin has the required permission
    if (!req.admin.permissions.includes(permission)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions.'
      });
    }

    next();
  };
};

// Validate admin input
exports.validateAdminInput = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// Check admin session (for redirect helpers)
exports.adminSession = (req, res, next) => {
  if (req.session && req.session.adminId) {
    // Admin is already logged in, redirect to dashboard
    return res.redirect('/admin/dashboard');
  }
  next();
};