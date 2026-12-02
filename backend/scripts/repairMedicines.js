require('dotenv').config({ path: require('path').resolve(__dirname, '..', '..', '.env') });
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const Medicine = require('../models/Medicine');

(async () => {
  try {
    await connectDB();
    const records = await Medicine.find({}).select('_id tags stock status isActive expiryDate').lean();
    let repaired = 0;

    for (const item of records) {
      const tags = (Array.isArray(item.tags) ? item.tags : [])
        .map(tag => String(tag || '').trim().slice(0, 50))
        .filter(Boolean);
      const update = { tags };

      // Normalize legacy records that were inserted before stock/status defaults
      // were consistently applied. Explicitly inactive records stay inactive.
      if (typeof item.isActive !== 'boolean') update.isActive = true;
      if (!item.status) update.status = Number(item.stock || 0) > 0 ? 'active' : 'out_of_stock';
      if (Number(item.stock || 0) <= 0 && item.status === 'active') update.status = 'out_of_stock';

      await Medicine.updateOne({ _id: item._id }, { $set: update }, { runValidators: false });
      repaired++;
    }

    console.log(`Medicine repair complete. Checked ${records.length} records; normalized ${repaired}.`);
    console.log('Next run: npm run seed (to insert/update the complete 50-item demo catalogue).');
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Medicine repair failed:', error.message);
    await mongoose.disconnect().catch(() => {});
    process.exit(1);
  }
})();
