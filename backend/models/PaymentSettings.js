const mongoose = require('mongoose');
const paymentSettingsSchema = new mongoose.Schema({
  key: { type: String, default: 'merchant', unique: true },
  upiId: { type: String, trim: true, maxlength: 120, default: '' },
  upiName: { type: String, trim: true, maxlength: 120, default: '' },
  qrImageUrl: { type: String, trim: true, maxlength: 1000, default: '' },
  bankName: { type: String, trim: true, maxlength: 120, default: '' },
  accountHolder: { type: String, trim: true, maxlength: 120, default: '' },
  accountNumber: { type: String, trim: true, maxlength: 40, default: '' },
  ifsc: { type: String, trim: true, uppercase: true, maxlength: 15, default: '' },
  branch: { type: String, trim: true, maxlength: 120, default: '' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' }
}, { timestamps: true });
module.exports = mongoose.models.PaymentSettings || mongoose.model('PaymentSettings', paymentSettingsSchema);
