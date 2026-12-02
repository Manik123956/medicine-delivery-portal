const Medicine = require('../models/Medicine');
const Category = require('../models/Category');
const InventoryLog = require('../models/InventoryLog');
const { validationResult } = require('express-validator');

// @route   GET /api/medicines
// @desc    Get all medicines with filtering, searching, and pagination
// @access  Public
exports.getAllMedicines = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 12,
      search,
      category,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      minPrice,
      maxPrice,
      prescriptionOnly
    } = req.query;

    const query = { isActive: true, status: 'active', stock: { $gt: 0 }, expiryDate: { $gt: new Date() } };

    // Search by name
    if (search) {
      query.name = { $regex: search, $options: 'i' };
    }

    // Filter by category
    if (category) {
      query.category = category;
    }

    // Filter by price range
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    // Filter by prescription only
    if (prescriptionOnly === 'true') {
      query.prescriptionRequired = true;
    }

    // Sort
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query
    const medicines = await Medicine.find(query)
      .populate('category', 'name')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit));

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

// @route   GET /api/medicines/:id
// @desc    Get single medicine by ID
// @access  Public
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

    // Increment views atomically. Do not call document.save() here: older
    // catalogue records may contain legacy tags that no longer satisfy the
    // current schema, and a page view must never make a valid GET fail.
    await Medicine.updateOne({ _id: medicine._id }, { $inc: { views: 1 } });
    medicine.views = (medicine.views || 0) + 1;

    res.json({
      success: true,
      medicine
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/medicines/featured
// @desc    Get featured medicines
// @access  Public
exports.getFeaturedMedicines = async (req, res, next) => {
  try {
    const medicines = await Medicine.find({
      isActive: true,
      status: 'active',
      stock: { $gt: 0 }
    })
      .populate('category', 'name')
      .sort({ salesCount: -1, views: -1 })
      .limit(8);

    res.json({
      success: true,
      medicines
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/medicines/popular
// @desc    Get popular medicines
// @access  Public
exports.getPopularMedicines = async (req, res, next) => {
  try {
    const medicines = await Medicine.find({
      isActive: true,
      status: 'active',
      stock: { $gt: 0 }
    })
      .populate('category', 'name')
      .sort({ salesCount: -1 })
      .limit(10);

    res.json({
      success: true,
      medicines
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/medicines/categories
// @desc    Get all categories
// @access  Public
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

// @route   GET /api/medicines/category/:name
// @desc    Get medicines by category
// @access  Public
exports.getMedicinesByCategory = async (req, res, next) => {
  try {
    const { name } = req.params;

    const category = await Category.findOne({ name: { $regex: name, $options: 'i' } });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: 'Category not found'
      });
    }

    const medicines = await Medicine.find({
      category: category._id,
      isActive: true,
      status: 'active',
      stock: { $gt: 0 },
      expiryDate: { $gt: new Date() }
    })
      .populate('category', 'name')
      .sort({ sortOrder: 1, name: 1 });

    res.json({
      success: true,
      category: category.name,
      medicines
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/medicines/low-stock
// @desc    Get low stock medicines
// @access  Public
exports.getLowStockMedicines = async (req, res, next) => {
  try {
    const medicines = await Medicine.find({
      isActive: true,
      stock: { $lte: 10 }
    })
      .sort({ stock: 1 });

    res.json({
      success: true,
      medicines
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/medicines/expiring-soon
// @desc    Get medicines expiring soon
// @access  Public
exports.getExpiringSoon = async (req, res, next) => {
  try {
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

    const medicines = await Medicine.find({
      expiryDate: {
        $gte: new Date(),
        $lte: thirtyDaysFromNow
      }
    })
      .sort({ expiryDate: 1 });

    res.json({
      success: true,
      medicines
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/medicines/search
// @desc    Search medicines
// @access  Public
exports.searchMedicines = async (req, res, next) => {
  try {
    const { q, page = 1, limit = 12 } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const query = {
      name: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' },
      isActive: true, status: 'active', stock: { $gt: 0 }, expiryDate: { $gt: new Date() }
    };

    const medicines = await Medicine.find(query)
      .populate('category', 'name')
      .sort({ name: 1 })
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