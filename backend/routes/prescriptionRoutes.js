const express = require('express');
const router = express.Router();
const prescriptionController = require('../controllers/prescriptionController');
const { isAuthenticated } = require('../middleware/auth');
const { isAdminAuthenticated } = require('../middleware/adminAuth');
const { uploadSingle, handleUploadErrors } = require('../middleware/upload');

// Upload prescription
router.post('/upload', isAuthenticated, (req, res, next) => {
  req.body.type = 'prescription'; // Set type for upload middleware
  next();
}, uploadSingle, handleUploadErrors, prescriptionController.uploadPrescription);

// Get user's prescriptions
router.get('/', isAuthenticated, prescriptionController.getUserPrescriptions);

// Get prescription by ID
router.get('/:id', isAuthenticated, prescriptionController.getPrescriptionById);

// Admin routes
router.get('/admin/all', isAdminAuthenticated, prescriptionController.getAllPrescriptions);
router.put('/admin/:id/approve', isAdminAuthenticated, prescriptionController.approvePrescription);
router.put('/admin/:id/reject', isAdminAuthenticated, prescriptionController.rejectPrescription);

module.exports = router;