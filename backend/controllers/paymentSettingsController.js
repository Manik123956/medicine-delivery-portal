const PaymentSettings = require('../models/PaymentSettings');

exports.getPublicSettings = async (req, res, next) => {
  try {
    const s = await PaymentSettings.findOne({ key: 'merchant' }).lean();
    res.json({ success: true, settings: s ? {
      upiId: s.upiId, upiName: s.upiName, qrImageUrl: s.qrImageUrl,
      bankName: s.bankName, accountHolder: s.accountHolder,
      accountNumber: s.accountNumber, ifsc: s.ifsc, branch: s.branch,
      upiConfigured: Boolean(s.upiId || s.qrImageUrl), bankConfigured: Boolean(s.accountNumber && s.ifsc)
    } : { upiConfigured: false, bankConfigured: false } });
  } catch (e) { next(e); }
};

exports.getAdminSettings = async (req, res, next) => {
  try {
    const s = await PaymentSettings.findOne({ key: 'merchant' }).lean();
    res.json({ success: true, settings: s || {} });
  } catch (e) { next(e); }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const fields = ['upiId','upiName','qrImageUrl','bankName','accountHolder','accountNumber','ifsc','branch'];
    const update = { updatedBy: req.admin._id };
    for (const field of fields) update[field] = String(req.body[field] || '').trim();
    if (req.file) update.qrImageUrl = `/uploads/${req.file.filename}`;
    if (update.upiId && !/^[\w.\-]{2,256}@[\w]{2,64}$/.test(update.upiId)) return res.status(400).json({ success:false, message:'Enter a valid UPI ID.' });
    if (update.ifsc && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(update.ifsc.toUpperCase())) return res.status(400).json({ success:false, message:'Enter a valid IFSC code.' });
    if (update.qrImageUrl && !(/^(https:\/\/|\/uploads\/)/i).test(update.qrImageUrl)) return res.status(400).json({ success:false, message:'QR image must be an HTTPS URL or a path inside /uploads/.' });
    const settings = await PaymentSettings.findOneAndUpdate({ key:'merchant' }, { $set:update, $setOnInsert:{ key:'merchant' } }, { new:true, upsert:true, runValidators:true });
    res.json({ success:true, message:'Payment details securely updated.', settings });
  } catch (e) { next(e); }
};
