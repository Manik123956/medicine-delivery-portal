const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { isAuthenticated } = require('../middleware/auth');
const { isAdminAuthenticated } = require('../middleware/adminAuth');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many admin login attempts. Try again in 15 minutes.' }
});

// User registration
router.post('/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('mobile').matches(/^[6-9]\d{9}$/).withMessage('Please enter a valid mobile number'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
  ],
  authController.register
);

// User login
router.post('/login',
  [
    body('email').optional().isEmail().withMessage('Please enter a valid email'),
    body('mobile').optional().matches(/^[6-9]\d{9}$/).withMessage('Please enter a valid mobile number'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  authController.login
);

// Admin login
router.post('/admin/login', adminLoginLimiter,
  [
    body('email').isEmail().withMessage('Please enter a valid email'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  authController.adminLogin
);

// Password recovery (rate limited to prevent email abuse)
const passwordRecoveryLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 5, standardHeaders: true, legacyHeaders: false, message: { success: false, message: 'Too many password recovery attempts. Try again in 15 minutes.' } });
router.post('/forgot-password', passwordRecoveryLimiter, authController.forgotPassword);
router.post('/reset-password', passwordRecoveryLimiter, authController.resetPassword);

// Logout
router.post('/logout', authController.logout);

// Get current user
router.get('/me', isAuthenticated, authController.getMe);

// Get current admin
router.get('/admin/me', isAdminAuthenticated, authController.getAdminMe);

// Check if user is authenticated
router.get('/check-auth', isAuthenticated, authController.checkAuth);

// Check if admin is authenticated
router.get('/admin/check-auth', isAdminAuthenticated, authController.checkAdminAuth);

module.exports = router;