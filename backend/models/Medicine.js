const mongoose = require('mongoose');

// Compare calendar dates, not timestamps. HTML date inputs are stored at
// midnight, so comparing them with the current time incorrectly rejects today.
function startOfTodayUTC() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

const medicineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Medicine name is required'],
    trim: true,
    maxlength: [100, 'Medicine name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: [true, 'Category is required']
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
    get: function(value) {
      return parseFloat(value.toFixed(2));
    }
  },
  stock: {
    type: Number,
    required: [true, 'Stock is required'],
    min: [0, 'Stock cannot be negative'],
    default: 0
  },
  manufacturer: {
    type: String,
    required: [true, 'Manufacturer is required'],
    trim: true,
    maxlength: [100, 'Manufacturer name cannot exceed 100 characters']
  },
  expiryDate: {
    type: Date,
    required: [true, 'Expiry date is required'],
    validate: {
      validator: function(value) {
        return value >= startOfTodayUTC();
      },
      message: 'Expiry date must be in the future'
    }
  },
  prescriptionRequired: {
    type: Boolean,
    default: false
  },
  image: {
    type: String,
    default: '/images/medicine-placeholder.svg'
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'out_of_stock'],
    default: 'active'
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [50, 'Tag cannot exceed 50 characters']
  }],
  dosage: {
    type: String,
    trim: true,
    maxlength: [200, 'Dosage information cannot exceed 200 characters']
  },
  composition: {
    type: String,
    trim: true,
    maxlength: [500, 'Composition cannot exceed 500 characters']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  views: {
    type: Number,
    default: 0
  },
  salesCount: {
    type: Number,
    default: 0
  },
  sortOrder: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true,
  toJSON: {
    virtuals: true
  }
});

// Virtual for checking if medicine is expired
medicineSchema.virtual('isExpired').get(function() {
  return this.expiryDate < startOfTodayUTC();
});

// Virtual for days until expiry
medicineSchema.virtual('daysUntilExpiry').get(function() {
  const diffTime = this.expiryDate - startOfTodayUTC();
  return Math.floor(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for low stock warning
medicineSchema.virtual('isLowStock').get(function() {
  return this.stock <= 10;
});

// Index for faster queries
medicineSchema.index({ name: 1, status: 1, isActive: 1 });
medicineSchema.index({ category: 1, status: 1 });
medicineSchema.index({ price: 1 });
medicineSchema.index({ stock: 1 });
medicineSchema.index({ expiryDate: 1 });

// Pre-save hook to update status based on stock
medicineSchema.pre('save', function(next) {
  if (this.stock === 0) {
    this.status = 'out_of_stock';
  } else if (this.stock > 0 && this.status === 'out_of_stock') {
    this.status = 'active';
  }
  next();
});

module.exports = mongoose.model('Medicine', medicineSchema);