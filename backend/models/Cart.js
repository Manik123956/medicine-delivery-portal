const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  medicine: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medicine',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1'],
    default: 1
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative']
  },
  totalPrice: {
    type: Number,
    required: true,
    min: [0, 'Total price cannot be negative']
  }
});

const cartSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  items: [cartItemSchema],
  subtotal: {
    type: Number,
    default: 0
  },
  totalItems: {
    type: Number,
    default: 0
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Virtual for cart total
cartSchema.virtual('total').get(function() {
  return this.items.reduce((total, item) => total + item.totalPrice, 0);
});

// Method to update cart totals
cartSchema.methods.updateTotals = function() {
  this.subtotal = this.items.reduce((total, item) => total + item.totalPrice, 0);
  this.totalItems = this.items.reduce((total, item) => total + item.quantity, 0);
  this.updatedAt = Date.now();
  return this.save();
};

// Method to add item to cart
cartSchema.methods.addItem = async function(medicine, quantity, price) {
  const existingItemIndex = this.items.findIndex(item =>
    item.medicine.toString() === medicine._id.toString()
  );

  if (existingItemIndex > -1) {
    // Update existing item
    this.items[existingItemIndex].quantity += quantity;
    this.items[existingItemIndex].totalPrice = this.items[existingItemIndex].quantity * price;
  } else {
    // Add new item
    this.items.push({
      medicine: medicine._id,
      quantity: quantity,
      price: price,
      totalPrice: quantity * price
    });
  }

  return this.updateTotals();
};

// Method to remove item from cart
cartSchema.methods.removeItem = async function(medicineId) {
  this.items = this.items.filter(item =>
    item.medicine.toString() !== medicineId.toString()
  );
  return this.updateTotals();
};

// Method to update item quantity
cartSchema.methods.updateItemQuantity = async function(medicineId, quantity, price) {
  const item = this.items.find(item =>
    item.medicine.toString() === medicineId.toString()
  );

  if (item) {
    item.quantity = quantity;
    item.totalPrice = quantity * price;
    return this.updateTotals();
  }

  return this;
};

// Method to clear cart
cartSchema.methods.clearCart = async function() {
  this.items = [];
  this.subtotal = 0;
  this.totalItems = 0;
  this.updatedAt = Date.now();
  return this.save();
};

// Index for faster queries
cartSchema.index({ user: 1 });

module.exports = mongoose.model('Cart', cartSchema);