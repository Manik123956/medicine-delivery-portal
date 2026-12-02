const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authController = require('../controllers/authController');
const { isAdminAuthenticated, checkPermission } = require('../middleware/adminAuth');
const { uploadSingle, handleUploadErrors } = require('../middleware/upload');

// Admin authentication routes
router.get('/check-auth', isAdminAuthenticated, authController.checkAdminAuth);

// Dashboard
router.get('/dashboard', isAdminAuthenticated, adminController.getDashboard);

// Orders
router.get('/orders', isAdminAuthenticated, adminController.getOrders);
router.get('/orders/:id', isAdminAuthenticated, adminController.getOrderById);
router.put('/orders/:id/status', isAdminAuthenticated, adminController.updateOrderStatus);
router.put('/orders/:id/payment-status', isAdminAuthenticated, adminController.updatePaymentStatus);
router.delete('/orders/:id', isAdminAuthenticated, adminController.cancelOrder);

// Users
router.get('/users', isAdminAuthenticated, adminController.getUsers);
router.get('/users/:id', isAdminAuthenticated, adminController.getUserById);
router.get('/users/:id/orders', isAdminAuthenticated, adminController.getUserOrders);

// Medicines
router.get('/medicines', isAdminAuthenticated, adminController.getMedicines);
router.get('/medicines/:id', isAdminAuthenticated, adminController.getMedicineById);
router.post('/medicines', isAdminAuthenticated, (req,res,next) => { req.body.type = 'medicine'; next(); }, uploadSingle, handleUploadErrors, adminController.createMedicine);
router.put('/medicines/:id', isAdminAuthenticated, (req,res,next) => { req.body.type = 'medicine'; next(); }, uploadSingle, handleUploadErrors, adminController.updateMedicine);
router.delete('/medicines/:id', isAdminAuthenticated, adminController.deleteMedicine);

// Categories
router.get('/categories', isAdminAuthenticated, adminController.getCategories);
router.post('/categories', isAdminAuthenticated, adminController.createCategory);
router.put('/categories/:id', isAdminAuthenticated, adminController.updateCategory);
router.delete('/categories/:id', isAdminAuthenticated, adminController.deleteCategory);

// Inventory
router.get('/inventory', isAdminAuthenticated, adminController.getInventoryLogs);

// Prescriptions
router.get('/prescriptions', isAdminAuthenticated, adminController.getPrescriptions);
router.put('/prescriptions/:id/approve', isAdminAuthenticated, adminController.approvePrescription);
router.put('/prescriptions/:id/reject', isAdminAuthenticated, adminController.rejectPrescription);

module.exports = router;