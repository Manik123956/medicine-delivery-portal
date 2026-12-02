const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Medicine = require('../models/Medicine');
const Prescription = require('../models/Prescription');
const InventoryLog = require('../models/InventoryLog'); // Added missing import
const { validationResult } = require('express-validator');

// @route   POST /api/orders
// @desc    Create new order
// @access  Private
exports.createOrder = async (req, res, next) => {
  const decremented = [];
  let createdOrder = null;
  try {
    const { shippingAddress, paymentMethod = 'cod', notes, paymentReference } = req.body;
    const required = ['name','mobile','address','city','state','pincode'];
    if (!shippingAddress || required.some(k => !String(shippingAddress[k] || '').trim())) {
      return res.status(400).json({ success:false, message:'Complete all delivery address fields.' });
    }
    if (!/^[6-9]\d{9}$/.test(String(shippingAddress.mobile)) || !/^\d{6}$/.test(String(shippingAddress.pincode))) {
      return res.status(400).json({ success:false, message:'Enter a valid 10-digit mobile number and 6-digit PIN code.' });
    }
    const allowedPaymentMethods = ['cod', 'upi', 'netbanking', 'card'];
    if (!allowedPaymentMethods.includes(paymentMethod)) return res.status(400).json({ success:false, message:'Please select a valid payment method.' });
    const reference = String(paymentReference || '').trim();
    if (['upi','netbanking'].includes(paymentMethod) && (!reference || reference.length > 120)) return res.status(400).json({ success:false, message:'Enter the UPI transaction ID / bank UTR after completing your transfer.' });

    const cart = await Cart.findOne({ user:req.user._id });
    if (!cart || !cart.items.length) return res.status(400).json({ success:false, message:'Your cart is empty.' });

    const orderItems = [];
    let subtotal = 0;
    for (const cartItem of cart.items) {
      const medicine = await Medicine.findById(cartItem.medicine);
      if (!medicine || !medicine.isActive || medicine.status !== 'active' || medicine.expiryDate <= new Date()) {
        return res.status(400).json({ success:false, message:`${medicine?.name || 'A medicine'} is currently unavailable.` });
      }
      if (!Number.isInteger(cartItem.quantity) || cartItem.quantity < 1 || medicine.stock < cartItem.quantity) {
        return res.status(409).json({ success:false, message:`Insufficient stock for ${medicine.name}. Available: ${medicine.stock}.` });
      }
      const itemTotal = Number((medicine.price * cartItem.quantity).toFixed(2));
      subtotal += itemTotal;
      orderItems.push({
        medicine:medicine._id, name:medicine.name, image:medicine.image,
        price:medicine.price, quantity:cartItem.quantity, totalPrice:itemTotal,
        prescriptionRequired:medicine.prescriptionRequired
      });
    }
    subtotal = Number(subtotal.toFixed(2));
    const deliveryCharges = subtotal >= 500 ? 0 : 50;

    // Reserve stock atomically before creating the order.
    for (const item of orderItems) {
      // Atomically reserve the purchased quantity and increment the sales counter.
      // findOneAndUpdate does not run the Medicine pre-save hook, so explicitly
      // switch the status when the remaining stock reaches zero.
      const updated = await Medicine.findOneAndUpdate(
        { _id:item.medicine, isActive:true, status:'active', stock:{ $gte:item.quantity }, expiryDate:{ $gt:new Date() } },
        { $inc:{ stock:-item.quantity } },
        { new:true, runValidators:true }
      );
      if (!updated) throw Object.assign(new Error(`Stock changed while ordering ${item.name}. Please retry.`), { status:409 });
      // Record the reservation immediately so any later failure can roll it back.
      decremented.push({ medicine:updated, item });
      if (updated.stock === 0) {
        await Medicine.updateOne({ _id:updated._id, stock:0 }, { $set:{ status:'out_of_stock' } });
      }
    }

    // Save the first status-history event in the SAME database insert as the order.
    // This prevents an order from existing without its initial history entry.
    createdOrder = await Order.create({
      orderNumber: Order.generateOrderNumber(),
      user:req.user._id,
      items:orderItems,
      subtotal,
      deliveryCharges,
      totalAmount:Number((subtotal + deliveryCharges).toFixed(2)),
      shippingAddress,
      paymentMethod,
      paymentReference: ['upi','netbanking'].includes(paymentMethod) ? reference : undefined,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending',
      notes,
      estimatedDelivery:new Date(Date.now()+3*24*60*60*1000),
      status: paymentMethod === 'cod' ? 'confirmed' : 'pending',
      statusHistory:[{ status: paymentMethod === 'cod' ? 'confirmed' : 'pending', timestamp:new Date(), notes: paymentMethod === 'cod' ? 'COD order confirmed' : 'Order placed; awaiting manual payment verification' }]
    });

    // Inventory audit logs are useful, but a logging failure must never delete a
    // successfully-created customer order or put reserved stock back for free.
    for (const entry of decremented) {
      try {
        await InventoryLog.create({
          medicine:entry.medicine._id,
          medicineName:entry.medicine.name,
          action:'stock_out',
          quantity:entry.item.quantity,
          previousStock:entry.medicine.stock+entry.item.quantity,
          currentStock:entry.medicine.stock,
          orderId:createdOrder._id,
          notes:`Order ${createdOrder.orderNumber}`
        });
      } catch (logError) {
        console.error('Order inventory log could not be saved:', logError.message);
      }
    }

    let cartCleared = true;
    try {
      cart.items = [];
      cart.subtotal = 0;
      cart.totalItems = 0;
      cart.updatedAt = new Date();
      await cart.save();
    } catch (cartError) {
      cartCleared = false;
      console.error('Order was saved but cart could not be cleared:', cartError.message);
    }

    return res.status(201).json({
      success:true,
      message: cartCleared ? 'Order placed and saved successfully.' : 'Order was saved successfully, but your cart could not be cleared. Please refresh your cart.',
      order:createdOrder,
      cartCleared
    });
  } catch (error) {
    // Roll back only if the order was NOT persisted. Once an order exists, never
    // delete it merely because a secondary task (audit log/cart cleanup) failed.
    if (!createdOrder) {
      for (const entry of decremented) {
        await Medicine.findByIdAndUpdate(entry.medicine._id,{ $inc:{ stock:entry.item.quantity }, $set:{ status:'active' } }).catch(rollbackError => {
          console.error('Stock rollback failed:', rollbackError.message);
        });
      }
    }
    if (error.status) return res.status(error.status).json({success:false,message:error.message});
    return next(error);
  }
};

// @route   GET /api/orders
// @desc    Get user's orders
// @access  Private
exports.getOrders = async (req, res, next) => {
  try {
    const pageNumber = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 50));
    const { status } = req.query;

    const query = { user: req.user._id };

    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(pageSize)
      .skip((pageNumber - 1) * pageSize);

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      orders,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/orders/:id
// @desc    Get single order details
// @access  Private
exports.getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order belongs to user
    if (order.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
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

// @route   GET /api/orders/:id/tracking
// @desc    Get order tracking information
// @access  Private
exports.getTracking = async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order belongs to user
    if (order.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      orderNumber: order.orderNumber,
      status: order.status,
      statusTimeline: order.statusTimeline,
      estimatedDelivery: order.estimatedDelivery
    });
  } catch (error) {
    next(error);
  }
};

// @route   DELETE /api/orders/:id
// @desc    Cancel order
// @access  Private
exports.cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const cancellationReason = String(reason || '').trim();
    if (!cancellationReason) {
      return res.status(400).json({ success: false, message: 'Please tell us why you are cancelling this order.' });
    }
    if (cancellationReason.length > 600) {
      return res.status(400).json({ success: false, message: 'Cancellation feedback must be 600 characters or fewer.' });
    }

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order belongs to user
    if (order.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Customer cancellations are allowed only before dispatch.
    if (!['pending', 'confirmed'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: order.status === 'cancelled' ? 'Order is already cancelled' : 'This order can no longer be cancelled online. Please contact support.'
      });
    }

    if (order.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Order is already cancelled'
      });
    }

    // Update order status
    await order.updateStatus('cancelled', cancellationReason);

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
          notes: `Order ${order.orderNumber} cancelled`
        });
      }
    }

    res.json({
      success: true,
      message: 'Order cancelled successfully',
      order
    });
  } catch (error) {
    next(error);
  }
};

// @route   GET /api/orders/:id/invoice
// @desc    Get order invoice
// @access  Private
exports.getInvoice = async (req, res, next) => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Check if order belongs to user
    if (order.user.toString() !== req.user.id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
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