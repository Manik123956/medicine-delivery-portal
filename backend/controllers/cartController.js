const Cart = require('../models/Cart');
const Medicine = require('../models/Medicine');
const { validationResult } = require('express-validator');

// @route   GET /api/cart
// @desc    Get user's cart
// @access  Private
exports.getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user.id }).populate('items.medicine', 'name image price stock status prescriptionRequired');

    if (!cart) {
      // Create new cart if doesn't exist
      cart = await Cart.create({ user: req.user.id });
    }

    res.json({
      success: true,
      cart
    });
  } catch (error) {
    next(error);
  }
};

// @route   POST /api/cart/add
// @desc    Add item to cart
// @access  Private
exports.addToCart = async (req, res, next) => {
  try {
    const { medicineId, quantity } = req.body;

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const medicine = await Medicine.findById(medicineId);

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: 'Medicine not found'
      });
    }

    if (medicine.status === 'out_of_stock') {
      return res.status(400).json({
        success: false,
        message: 'Medicine is out of stock'
      });
    }

    let cart = await Cart.findOne({ user: req.user.id });
    const existing = cart && cart.items.find(item => item.medicine.toString() === medicineId);
    const requestedTotal = Number(quantity) + (existing ? existing.quantity : 0);
    if (medicine.stock < requestedTotal) {
      return res.status(400).json({
        success: false,
        message: `Only ${medicine.stock} units available in total`
      });
    }

    

    if (!cart) {
      cart = await Cart.create({ user: req.user.id });
    }

    await cart.addItem(medicine, quantity, medicine.price);
    cart = await Cart.findById(cart._id).populate('items.medicine', 'name image price stock status prescriptionRequired');

    res.json({
      success: true,
      message: 'Item added to cart',
      cart
    });
  } catch (error) {
    next(error);
  }
};

// @route   PUT /api/cart/update/:medicineId
// @desc    Update cart item quantity
// @access  Private
exports.updateCartItem = async (req, res, next) => {
  try {
    const { medicineId } = req.params;
    const { quantity } = req.body;

    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    if (quantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be at least 1'
      });
    }

    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found'
      });
    }

    const item = cart.items.find(item =>
      item.medicine.toString() === medicineId
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found in cart'
      });
    }

    // Check if new quantity exceeds stock
    const medicine = await Medicine.findById(medicineId);
    if (!medicine) return res.status(404).json({ success:false, message:'Medicine not found' });
    if (medicine.stock < quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${medicine.stock} units available`
      });
    }

    await cart.updateItemQuantity(medicineId, quantity, medicine.price);
    const refreshedCart = await Cart.findById(cart._id).populate('items.medicine', 'name image price stock status prescriptionRequired');

    res.json({
      success: true,
      message: 'Cart updated',
      cart: refreshedCart
    });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/cart/remove/:medicineId
// @desc    Remove item from cart
// @access  Private
exports.removeFromCart = async (req, res, next) => {
  try {
    const { medicineId } = req.params;

    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found'
      });
    }

    const item = cart.items.find(item =>
      item.medicine.toString() === medicineId
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found in cart'
      });
    }

    await cart.removeItem(medicineId);

    res.json({
      success: true,
      message: 'Item removed from cart',
      cart
    });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/cart/clear
// @desc    Clear entire cart
// @access  Private
exports.clearCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found'
      });
    }

    await cart.clearCart();

    res.json({
      success: true,
      message: 'Cart cleared',
      cart
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/cart/count
// @desc    Get cart item count
// @access  Private
exports.getCartCount = async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user.id });

    if (!cart) {
      return res.json({
        success: true,
        count: 0
      });
    }

    res.json({
      success: true,
      count: cart.totalItems
    });
  } catch (error) {
    next(error);
  }
};