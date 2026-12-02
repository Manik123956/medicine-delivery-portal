const mongoose = require('mongoose');
const crypto = require('crypto');

// Collision-resistant order reference generated on the server.
function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

const orderItemSchema = new mongoose.Schema({
  medicine: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Medicine',
    required: true
  },
  name: {
    type: String,
    required: true
  },
  image: {
    type: String
  },
  price: {
    type: Number,
    required: true,
    min: [0, 'Price cannot be negative']
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  totalPrice: {
    type: Number,
    required: true,
    min: [0, 'Total price cannot be negative']
  },
  prescriptionRequired: {
    type: Boolean,
    default: false
  },
  prescriptionApproved: {
    type: Boolean,
    default: false
  }
});

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
    required: true,
    default: generateOrderNumber,
    trim: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  items: [orderItemSchema],
  subtotal: {
    type: Number,
    required: true,
    min: [0, 'Subtotal cannot be negative']
  },
  deliveryCharges: {
    type: Number,
    default: 0,
    min: [0, 'Delivery charges cannot be negative']
  },
  discount: {
    type: Number,
    default: 0,
    min: [0, 'Discount cannot be negative']
  },
  totalAmount: {
    type: Number,
    required: true,
    min: [0, 'Total amount cannot be negative']
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
    default: 'pending'
  },
  paymentMethod: {
    type: String,
    enum: ['cod', 'upi', 'netbanking', 'card', 'online'],
    default: 'cod'
  },
  paymentReference: { type: String, trim: true, maxlength: 120 },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed'],
    default: 'pending'
  },
  shippingAddress: {
    name: {
      type: String,
      required: true
    },
    mobile: {
      type: String,
      required: true
    },
    address: {
      type: String,
      required: true
    },
    city: {
      type: String,
      required: true
    },
    state: {
      type: String,
      required: true
    },
    pincode: {
      type: String,
      required: true
    },
    landmark: {
      type: String
    }
  },
  estimatedDelivery: {
    type: Date
  },
  deliveredAt: {
    type: Date
  },
  cancelledAt: {
    type: Date
  },
  cancelledReason: {
    type: String
  },
  notes: {
    type: String
  },
  trackingNumber: {
    type: String
  },
  statusHistory: {
    type: [{
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled']
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    notes: {
      type: String
    }
  }],
    default: []
  }
}, {
  timestamps: true
});

// Virtual for order status timeline
orderSchema.virtual('statusTimeline').get(function() {
  const timeline = [];

  if (this.statusHistory && this.statusHistory.length > 0) {
    this.statusHistory.forEach(entry => {
      timeline.push({
        status: entry.status,
        timestamp: entry.timestamp,
        notes: entry.notes
      });
    });
  }

  return timeline;
});

// Method to add status to history
orderSchema.methods.addStatusHistory = function(status, notes = '') {
  this.statusHistory.push({
    status: status,
    notes: notes
  });
  return this.save();
};

// Method to update order status
orderSchema.methods.updateStatus = async function(newStatus, notes = '') {
  const oldStatus = this.status;
  this.status = newStatus;

  if (newStatus === 'cancelled') {
    this.cancelledAt = new Date();
    this.cancelledReason = notes;
  } else if (newStatus === 'delivered') {
    this.deliveredAt = new Date();
  }

  await this.addStatusHistory(newStatus, notes);

  // NOTE: Stock restoration and sales count updates are handled by
  // controllers/adminController, not here, to keep a single source of
  // truth for inventory changes.

  return this.save();
};

// Public generator for controllers and other server-side workflows.
orderSchema.statics.generateOrderNumber = generateOrderNumber;

// Final safety net: ensure the required reference exists before validation.
// This also covers documents created by code paths that omit orderNumber.
orderSchema.pre('validate', function() {
  if (!this.orderNumber) this.orderNumber = generateOrderNumber();
});

// Index for faster queries
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ user: 1, status: 1 });
orderSchema.index({ orderNumber: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);