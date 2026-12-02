const mongoose = require('mongoose');

const inventoryLogSchema = new mongoose.Schema({
  medicine: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medicine',
    required: true
  },
  medicineName: {
    type: String,
    required: true
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category'
  },
  action: {
    type: String,
    enum: ['stock_in', 'stock_out', 'stock_adjustment', 'expiry_check', 'low_stock_alert'],
    required: true
  },
  quantity: {
    type: Number,
    required: true
  },
  previousStock: {
    type: Number,
    required: true
  },
  currentStock: {
    type: Number,
    required: true
  },
  reason: {
    type: String,
    trim: true,
    maxlength: [200, 'Reason cannot exceed 200 characters']
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order'
  },
  admin: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  expiryDate: {
    type: Date
  },
  daysUntilExpiry: {
    type: Number
  },
  isLowStock: {
    type: Boolean,
    default: false
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  }
}, {
  timestamps: true
});

// Index for faster queries
inventoryLogSchema.index({ medicine: 1 });
inventoryLogSchema.index({ action: 1 });
inventoryLogSchema.index({ createdAt: -1 });
inventoryLogSchema.index({ isLowStock: 1 });
inventoryLogSchema.index({ daysUntilExpiry: 1 });

module.exports = mongoose.model('InventoryLog', inventoryLogSchema);