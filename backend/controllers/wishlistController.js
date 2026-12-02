const Wishlist = require('../models/Wishlist');
const Medicine = require('../models/Medicine');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');

// @route   GET /api/wishlist
// @desc    Get user's wishlist
// @access  Private
exports.getWishlist = async (req, res, next) => {
  try {
    let wishlist = await Wishlist.findOne({ user: req.user.id }).populate('items.medicine', 'name image price stock status category');

    if (!wishlist) {
      // Create new wishlist if doesn't exist
      wishlist = await Wishlist.create({ user: req.user.id });
    }

    res.json({
      success: true,
      wishlist
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/wishlist/add
// @desc    Add item to wishlist
// @access  Private
exports.addToWishlist = async (req, res, next) => {
  try {
    const medicineId = String(req.body?.medicineId || '').trim();
    if (!mongoose.Types.ObjectId.isValid(medicineId)) {
      return res.status(400).json({ success: false, message: 'Please select a valid medicine.' });
    }

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: 'Please check the medicine details.', errors: errors.array() });
    }

    const medicine = await Medicine.findOne({ _id: medicineId, isActive: true });
    if (!medicine) {
      return res.status(404).json({ success: false, message: 'This medicine is no longer available.' });
    }
    if (medicine.stock <= 0 || medicine.status === 'out_of_stock') {
      return res.status(400).json({ success: false, message: 'This medicine is currently out of stock.' });
    }

    const userId = req.user._id;
    let wishlist = await Wishlist.findOne({ user: userId });
    if (!wishlist) {
      try {
        wishlist = await Wishlist.create({ user: userId, items: [] });
      } catch (createError) {
        // A simultaneous first add can create the unique user wishlist first.
        if (createError.code !== 11000) throw createError;
        wishlist = await Wishlist.findOne({ user: userId });
      }
    }

    const alreadySaved = wishlist.items.some(item => String(item.medicine) === String(medicine._id));
    if (!alreadySaved) await wishlist.addItem(medicine);
    await wishlist.populate('items.medicine', 'name image price stock status category');

    return res.status(200).json({
      success: true,
      alreadySaved,
      message: alreadySaved ? 'This medicine is already in your wishlist.' : 'Medicine added to your wishlist.',
      wishlist
    });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/wishlist/remove/:medicineId
// @desc    Remove item from wishlist
// @access  Private
exports.removeFromWishlist = async (req, res, next) => {
  try {
    const { medicineId } = req.params;

    const wishlist = await Wishlist.findOne({ user: req.user.id });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: 'Wishlist not found'
      });
    }

    await wishlist.removeItem(medicineId);

    res.json({
      success: true,
      message: 'Item removed from wishlist',
      wishlist
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/wishlist/move-to-cart/:medicineId
// @desc    Move item from wishlist to cart
// @access  Private
exports.moveToCart = async (req, res, next) => {
  try {
    const { medicineId } = req.params;

    const wishlist = await Wishlist.findOne({ user: req.user.id });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: 'Wishlist not found'
      });
    }

    const cart = await wishlist.moveToCart(medicineId, req.user.id);

    res.json({
      success: true,
      message: 'Item moved to cart',
      wishlist,
      cart
    });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/wishlist/clear
// @desc    Clear entire wishlist
// @access  Private
exports.clearWishlist = async (req, res, next) => {
  try {
    const wishlist = await Wishlist.findOne({ user: req.user.id });

    if (!wishlist) {
      return res.status(404).json({
        success: false,
        message: 'Wishlist not found'
      });
    }

    await wishlist.clearWishlist();

    res.json({
      success: true,
      message: 'Wishlist cleared',
      wishlist
    });
  } catch (error) {
    next(error);
  }
};