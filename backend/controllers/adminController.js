const User = require('../models/User');
const Admin = require('../models/Admin');
const Medicine = require('../models/Medicine');
const Category = require('../models/Category');
const Order = require('../models/Order');
const Prescription = require('../models/Prescription');
const InventoryLog = require('../models/InventoryLog');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const { uploadsDir } = require('../config/uploads');

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin)
exports.getDashboard = async (req, res, next) => {
  try {
    const [
      totalMedicines,
      totalUsers,
      totalOrders,
      totalRevenue,
      pendingOrders,
      deliveredOrders,
      cancelledOrders,
      lowStockMedicines,
      recentOrders,
      recentUsers,
      categorySales
    ] = await Promise.all([
      Medicine.countDocuments({ isActive: true }),
      User.countDocuments({ isActive: true }),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalAmount' } } }
      ]),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'delivered' }),
      Order.countDocuments({ status: 'cancelled' }),
      Medicine.countDocuments({ stock: { $lte: 10 }, isActive: true }),
      Order.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('user', 'name email'),
      User.find()
        .sort({ createdAt: -1 })
        .limit(10),
      Order.aggregate([
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.medicine',
            totalSales: { $sum: { $multiply: ['$items.quantity', '$items.price'] } }
          }
        },
        { $sort: { totalSales: -1 } },
        { $limit: 7 }
      ])
    ]);

    // Get medicines by category sales
    const categoryStats = await Order.aggregate([
      { $unwind: '$items' },
      { $lookup: { from: 'medicines', localField: 'items.medicine', foreignField: '_id', as: 'medicine' } },
      { $unwind: '$medicine' },
      { $lookup: { from: 'categories', localField: 'medicine.category', foreignField: '_id', as: 'category' } },
      { $unwind: '$category' },
      {
        $group: {
          _id: '$category._id',
          categoryName: { $first: '$category.name' },
          totalSales: { $sum: { $multiply: ['$items.quantity', '$items.price'] } },
          itemCount: { $sum: '$items.quantity' }
        }
      },
      { $sort: { totalSales: -1 } }
    ]);

    res.json({
      success: true,
      stats: {
        totalMedicines,
        totalUsers,
        totalOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        pendingOrders,
        deliveredOrders,
        cancelledOrders,
        lowStockMedicines
      },
      recentOrders,
      recentUsers,
      categorySales,
      categoryStats
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/orders
// @desc    Get all orders with filtering
// @access  Private (Admin)
exports.getOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    if (search) {
      query.orderNumber = { $regex: search, $options: 'i' };
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('user', 'name email mobile');

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      orders,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/orders/:id
// @desc    Get single order details
// @access  Private (Admin)
exports.getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id)
      .populate('user', 'name email mobile');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.json({
      success: true,
      order
    });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/admin/orders/:id/status
// @desc    Update order status
// @access  Private (Admin)
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const oldStatus = order.status;
    const allowedStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
    if (!allowedStatuses.includes(status)) return res.status(400).json({ success: false, message: 'Invalid order status' });
    if (oldStatus === 'cancelled' || oldStatus === 'delivered') return res.status(400).json({ success: false, message: 'This order can no longer be updated' });
    if (['upi','netbanking'].includes(order.paymentMethod) && order.paymentStatus !== 'paid' && ['confirmed','shipped','delivered'].includes(status)) return res.status(400).json({ success:false, message:'Verify the UPI / bank transfer first. The order cannot be confirmed before payment verification.' });
    if (['shipped','delivered'].includes(status) && order.items.some(item => item.prescriptionRequired && !item.prescriptionApproved)) {
      return res.status(400).json({ success:false, message:'This order contains prescription-required medicine. Approve its prescription before dispatch.' });
    }
    if (status === 'cancelled') return res.status(400).json({ success: false, message: 'Use the cancel order action to cancel and restore stock safely' });
    await order.updateStatus(status, notes || `Status changed from ${oldStatus} to ${status}`);

    res.json({
      success: true,
      message: 'Order status updated',
      order
    });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/admin/orders/:id
// @desc    Cancel order
// @access  Private (Admin)
exports.cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }
    if (order.status === 'cancelled' || order.status === 'delivered') {
      return res.status(400).json({ success: false, message: 'Order cannot be cancelled in its current state' });
    }

    // Restore stock
    for (const item of order.items) {
      const medicine = await Medicine.findById(item.medicine);
      if (medicine) {
        medicine.stock += item.quantity;
        await medicine.save();

        // Log inventory
        await InventoryLog.create({
          medicine: medicine._id,
          medicineName: medicine.name,
          action: 'stock_in',
          quantity: item.quantity,
          previousStock: medicine.stock - item.quantity,
          currentStock: medicine.stock,
          orderId: order._id,
          notes: `Order ${order.orderNumber} cancelled by admin`
        });
      }
    }

    await order.updateStatus('cancelled', reason || 'Admin cancelled');

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      order
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/users
// @desc    Get all users
// @access  Private (Admin)
exports.getUsers = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { mobile: { $regex: search, $options: 'i' } }
      ];
    }

    const users = await User.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await User.countDocuments(query);

    res.json({
      success: true,
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/users/:id
// @desc    Get single user details
// @access  Private (Admin)
exports.getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      user
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/users/:id/orders
// @desc    Get user's orders
// @access  Private (Admin)
exports.getUserOrders = async (req, res, next) => {
  try {
    const { id } = req.params;

    const orders = await Order.find({ user: id })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      orders
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/medicines
// @desc    Get all medicines with filtering
// @access  Private (Admin)
exports.getMedicines = async (req, res, next) => {
  try {
    const { page = 1, limit = 12, search, category, status } = req.query;

    const query = {};

    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    if (category) {
      query.category = category;
    }

    if (status) {
      query.status = status;
    }

    const medicines = await Medicine.find(query)
      .populate('category', 'name')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Medicine.countDocuments(query);

    res.json({
      success: true,
      medicines,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/medicines/:id
// @desc    Get single medicine details
// @access  Private (Admin)
exports.getMedicineById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const medicine = await Medicine.findById(id)
      .populate('category', 'name');

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: 'Medicine not found'
      });
    }

    res.json({
      success: true,
      medicine
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/admin/medicines
// @desc    Create new medicine
// @access  Private (Admin)
exports.createMedicine = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Please correct the medicine details.', errors: errors.array() });
    }

    // Multipart form values arrive as strings. Normalize them explicitly before
    // passing data to Mongoose so empty/invalid numbers cannot be saved as NaN.
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const manufacturer = String(req.body.manufacturer || '').trim();
    const categoryId = String(req.body.category || '').trim();
    const price = Number(req.body.price);
    const stock = Number(req.body.stock);
    const rawExpiry = String(req.body.expiryDate || '').trim();

    const missing = [];
    if (!name) missing.push('Medicine name');
    if (!description) missing.push('Description');
    if (!manufacturer) missing.push('Manufacturer');
    if (!categoryId) missing.push('Category');
    if (!rawExpiry) missing.push('Expiry date');
    if (req.body.price === undefined || req.body.price === '' || !Number.isFinite(price)) missing.push('Valid price');
    if (req.body.stock === undefined || req.body.stock === '' || !Number.isFinite(stock)) missing.push('Valid stock');
    if (missing.length) {
      return res.status(400).json({ success: false, message: `Please provide: ${missing.join(', ')}.` });
    }
    if (price < 0 || stock < 0) {
      return res.status(400).json({ success: false, message: 'Price and stock cannot be negative.' });
    }
    if (!mongoose.Types.ObjectId.isValid(categoryId) || !(await Category.exists({ _id: categoryId }))) {
      return res.status(400).json({ success: false, message: 'Please select a valid medicine category.' });
    }

    // HTML date inputs provide YYYY-MM-DD. Store the calendar date at UTC
    // midnight so it remains valid for the entire selected day.
    const expiryDate = /^\d{4}-\d{2}-\d{2}$/.test(rawExpiry)
      ? new Date(`${rawExpiry}T00:00:00.000Z`)
      : new Date(rawExpiry);
    if (Number.isNaN(expiryDate.getTime())) {
      return res.status(400).json({ success: false, message: 'Please enter a valid expiry date.' });
    }

    const medicineData = {
      name, description, manufacturer, category: categoryId,
      price, stock, expiryDate,
      prescriptionRequired: req.body.prescriptionRequired === true || req.body.prescriptionRequired === 'true',
      ...(req.file ? { image: `/uploads/medicines/${req.file.filename}` } : {})
    };
    const medicine = await Medicine.create(medicineData);

    return res.status(201).json({ success: true, message: 'Medicine created successfully', medicine });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ success: false, message: Object.values(error.errors).map(item => item.message).join(' ') });
    }
    next(error);
  }
};

// @route   PUT /api/admin/medicines/:id
// @desc    Update medicine
// @access  Private (Admin)
exports.updateMedicine = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (req.file) req.body.image = `/uploads/medicines/${req.file.filename}`;
    const medicine = await Medicine.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: 'Medicine not found'
      });
    }

    res.json({
      success: true,
      message: 'Medicine updated successfully',
      medicine
    });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/admin/medicines/:id
// @desc    Delete medicine
// @access  Private (Admin)
exports.deleteMedicine = async (req, res, next) => {
  try {
    const { id } = req.params;

    const medicine = await Medicine.findByIdAndDelete(id);

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: 'Medicine not found'
      });
    }

    res.json({
      success: true,
      message: 'Medicine deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/categories
// @desc    Get all categories
// @access  Private (Admin)
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Category.find({ isActive: true })
      .sort({ sortOrder: 1 });

    res.json({
      success: true,
      categories
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/admin/categories
// @desc    Create category
// @access  Private (Admin)
exports.createCategory = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const category = await Category.create(req.body);

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category
    });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/admin/categories/:id
// @desc    Update category
// @access  Private (Admin)
exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.json({
      success: true,
      message: 'Category updated successfully',
      category
    });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/admin/categories/:id
// @desc    Delete category
// @access  Private (Admin)
exports.deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;

    const category = await Category.findByIdAndDelete(id);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    res.json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/inventory
// @desc    Get inventory logs
// @access  Private (Admin)
exports.getInventoryLogs = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, action } = req.query;

    const query = {};

    if (action) {
      query.action = action;
    }

    const logs = await InventoryLog.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await InventoryLog.countDocuments(query);

    res.json({
      success: true,
      logs,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/admin/prescriptions
// @desc    Get all prescriptions
// @access  Private (Admin)
exports.getPrescriptions = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, status } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    const prescriptions = await Prescription.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit))
      .populate('user', 'name email mobile')
      .populate('order', 'orderNumber');

    // Verify the stored document exists so the dashboard never offers a dead link.
    const prescriptionsWithFileStatus = prescriptions.map((item) => {
      const record = item.toObject();
      const relativePath = String(record.prescriptionImage || '').replace(/^\/+/, '');
      const absolutePath = path.resolve(uploadsDir, relativePath.replace(/^uploads\//, ''));
      const insideUploads = absolutePath.startsWith(path.resolve(uploadsDir) + path.sep);
      record.fileAvailable = insideUploads && fs.existsSync(absolutePath) && fs.statSync(absolutePath).isFile();
      return record;
    });

    const total = await Prescription.countDocuments(query);

    res.json({
      success: true,
      prescriptions: prescriptionsWithFileStatus,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/admin/prescriptions/:id/approve
// @desc    Approve prescription
// @access  Private (Admin)
exports.approvePrescription = async (req, res, next) => {
  try {
    const { id } = req.params;

    const prescription = await Prescription.findById(id);

    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: 'Prescription not found'
      });
    }

    const relativePath = String(prescription.prescriptionImage || '').replace(/^\/+/, '');
    const absolutePath = path.resolve(uploadsDir, relativePath.replace(/^uploads\//, ''));
    const insideUploads = absolutePath.startsWith(path.resolve(uploadsDir) + path.sep);
    if (!insideUploads || !fs.existsSync(absolutePath) || !fs.statSync(absolutePath).isFile()) {
      return res.status(409).json({
        success: false,
        message: 'Prescription file is missing from server storage. Restore the uploads/prescriptions folder or ask the customer to upload it again before approval.'
      });
    }

    await prescription.approve(req.admin.id);
    const linkedOrder = await Order.findById(prescription.order);
    if (linkedOrder) {
      linkedOrder.items.forEach(item => { if (item.prescriptionRequired) item.prescriptionApproved = true; });
      await linkedOrder.save();
    }

    res.json({
      success: true,
      message: 'Prescription approved successfully',
      prescription
    });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/admin/prescriptions/:id/reject
// @desc    Reject prescription
// @access  Private (Admin)
exports.rejectPrescription = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const prescription = await Prescription.findById(id);

    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: 'Prescription not found'
      });
    }

    await prescription.reject(req.admin.id, reason);

    res.json({
      success: true,
      message: 'Prescription rejected successfully',
      prescription
    });
  } catch (error) {
    next(error);
  }
};
// Verify a manually received UPI/bank transfer after checking the merchant statement.
exports.updatePaymentStatus = async (req, res, next) => {
  try {
    const { paymentStatus } = req.body;
    if (paymentStatus !== 'paid') return res.status(400).json({ success:false, message:'Only verified payments can be marked paid here.' });
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success:false, message:'Order not found.' });
    if (!['upi','netbanking'].includes(order.paymentMethod)) return res.status(400).json({ success:false, message:'Manual verification is only available for UPI and bank transfers.' });
    if (order.status === 'cancelled') return res.status(400).json({ success:false, message:'Cancelled orders cannot be marked paid.' });
    if (!order.paymentReference) return res.status(400).json({ success:false, message:'Customer has not submitted a transaction reference yet.' });
    order.paymentStatus = 'paid';
    if (order.status === 'pending') {
      order.status = 'confirmed';
      order.statusHistory.push({ status:'confirmed', timestamp:new Date(), notes:'Payment manually verified by admin; order confirmed.' });
    }
    await order.save();
    res.json({ success:true, message:'Payment verified and order confirmed.', order });
  } catch (error) { next(error); }
};
