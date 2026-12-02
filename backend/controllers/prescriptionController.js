const Prescription = require('../models/Prescription');
const Order = require('../models/Order');
const Medicine = require('../models/Medicine');
const path = require('path');

// @route   POST /api/prescriptions/upload
// @desc    Upload a prescription
// @access  Private
exports.uploadPrescription = async (req, res, next) => {
  try {
    const { orderId, prescriptionType, doctorName, diagnosis, notes } = req.body;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a prescription image/document'
      });
    }

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required'
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Identify medicines in the order that require prescription
    const prescriptionMedicines = order.items
      .filter(item => item.prescriptionRequired)
      .map(item => ({
        medicine: item.medicine,
        name: item.name,
        quantity: item.quantity
      }));

    if (prescriptionMedicines.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'This order does not contain medicines requiring a prescription'
      });
    }

    const prescriptionImage = `/uploads/prescriptions/${req.file.filename}`;

    const prescription = await Prescription.create({
      order: orderId,
      user: req.user.id,
      medicines: prescriptionMedicines,
      prescriptionImage,
      prescriptionType: prescriptionType || 'new',
      doctorName,
      doctorLicense: req.body.doctorLicense,
      diagnosis,
      notes,
      status: 'pending'
    });

    res.status(201).json({
      success: true,
      message: 'Prescription uploaded successfully',
      prescription
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/prescriptions
// @desc    Get user's prescriptions
// @access  Private
exports.getUserPrescriptions = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = { user: req.user.id };
    if (status) query.status = status;

    const prescriptions = await Prescription.find(query)
      .populate('order', 'orderNumber')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      prescriptions
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/prescriptions/:id
// @desc    Get prescription by ID
// @access  Private
exports.getPrescriptionById = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id)
      .populate('order', 'orderNumber status');

    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: 'Prescription not found'
      });
    }

    if (prescription.user.toString() !== req.user.id.toString() && !req.admin) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      prescription
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/prescriptions/admin/all
// @desc    Get all prescriptions (Admin)
// @access  Private (Admin)
exports.getAllPrescriptions = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = {};
    if (status) query.status = status;

    const prescriptions = await Prescription.find(query)
      .populate('user', 'name email')
      .populate('order', 'orderNumber status')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      prescriptions
    });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/prescriptions/admin/:id/approve
// @desc    Approve prescription (Admin)
// @access  Private (Admin)
exports.approvePrescription = async (req, res, next) => {
  try {
    const prescription = await Prescription.findById(req.params.id);
    if (!prescription) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    await prescription.approve(req.admin.id);

    // Update order items: mark prescriptionApproved = true
    const order = await Order.findById(prescription.order);
    if (order) {
      order.items.forEach(item => {
        if (item.prescriptionRequired) {
          item.prescriptionApproved = true;
        }
      });
      await order.save();
    }

    res.json({
      success: true,
      message: 'Prescription approved',
      prescription
    });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/prescriptions/admin/:id/reject
// @desc    Reject prescription (Admin)
// @access  Private (Admin)
exports.rejectPrescription = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const prescription = await Prescription.findById(req.params.id);
    if (!prescription) {
      return res.status(404).json({ success: false, message: 'Prescription not found' });
    }

    await prescription.reject(req.admin.id, reason || 'Invalid prescription');

    res.json({
      success: true,
      message: 'Prescription rejected',
      prescription
    });
  } catch (error) {
    next(error);
  }
};
