const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema({
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  medicines: [{
    medicine: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Medicine',
      required: true
    },
    name: {
      type: String,
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1']
    }
  }],
  prescriptionImage: {
    type: String,
    required: true
  },
  prescriptionType: {
    type: String,
    enum: ['new', 'refill'],
    default: 'new'
  },
  doctorName: {
    type: String,
    trim: true,
    maxlength: [100, 'Doctor name cannot exceed 100 characters']
  },
  doctorLicense: {
    type: String,
    trim: true,
    maxlength: [50, 'License number cannot exceed 50 characters']
  },
  diagnosis: {
    type: String,
    trim: true,
    maxlength: [500, 'Diagnosis cannot exceed 500 characters']
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'Notes cannot exceed 500 characters']
  },
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  approvedAt: {
    type: Date
  },
  rejectedReason: {
    type: String,
    trim: true
  },
  reviewedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Method to approve prescription
prescriptionSchema.methods.approve = async function(adminId) {
  this.status = 'approved';
  this.approvedBy = adminId;
  this.approvedAt = new Date();
  this.reviewedAt = new Date();
  return this.save();
};

// Method to reject prescription
prescriptionSchema.methods.reject = async function(adminId, reason) {
  this.status = 'rejected';
  this.approvedBy = adminId;
  this.rejectedReason = reason;
  this.reviewedAt = new Date();
  return this.save();
};

// Index for faster queries
prescriptionSchema.index({ order: 1 });
prescriptionSchema.index({ user: 1 });
prescriptionSchema.index({ status: 1 });
prescriptionSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Prescription', prescriptionSchema);