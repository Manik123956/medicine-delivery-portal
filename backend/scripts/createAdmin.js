require('dotenv').config({ path: require('path').resolve(__dirname, '..', '..', '.env') });

const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const { connectDB } = require('../config/db');
const Admin = require('../models/Admin');

(async () => {
  try {
    const name = (process.env.ADMIN_NAME || '').trim();
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || '';

    if (!name || !email || password.length < 10) {
      throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (minimum 10 characters) in your .env file before running npm run create-admin.');
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new Error('ADMIN_EMAIL must be a valid email address.');
    }

    await connectDB();

    // Disable the old publicly documented demo account so it cannot remain a back door.
    if (email !== 'admin@medcare.com') {
      await Admin.updateOne({ email: 'admin@medcare.com' }, { $set: { isActive: false } });
    }

    let admin = await Admin.findOne({ email });
    if (admin) {
      admin.name = name;
      admin.password = password;
      admin.role = 'super_admin';
      admin.permissions = ['users', 'medicines', 'orders', 'categories', 'inventory', 'analytics'];
      admin.isActive = true;
      await admin.save();
      console.log(`Updated administrator credentials for ${email}`);
    } else {
      admin = await Admin.create({
        name, email, password, role: 'super_admin',
        permissions: ['users', 'medicines', 'orders', 'categories', 'inventory', 'analytics'],
        isActive: true
      });
      console.log(`Created administrator account for ${email}`);
    }
    console.log('Use the configured email and password on /admin.');
    await require('mongoose').disconnect();
    process.exit(0);
  } catch (error) {
    console.error('Admin setup error:', error.message);
    await require('mongoose').disconnect().catch(() => {});
    process.exit(1);
  }
})();
