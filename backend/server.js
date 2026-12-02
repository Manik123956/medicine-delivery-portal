const dns = require('dns');
dns.setServers(['8.8.8.8', '8.8.4.4']);

const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });
const express = require('express');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const mongoose = require('mongoose');
const { uploadsDir } = require('./config/uploads');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const compression = require('compression');

// Import routes
const authRoutes = require('./routes/authRoutes');
const medicineRoutes = require('./routes/medicineRoutes');
const cartRoutes = require('./routes/cartRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const profileRoutes = require('./routes/profileRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const prescriptionRoutes = require('./routes/prescriptionRoutes');

// Import middleware
const { errorHandler, notFound } = require('./middleware/errorHandler');
const { connectDB } = require('./config/db');

// Frontend is a separate folder, served by this backend on the same origin.
const frontendDir = path.resolve(__dirname, '..', 'frontend', 'public');

// Initialize app
const app = express();
app.set('trust proxy', 1);

// Connect to database
connectDB();

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'"]
    }
  }
}));
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));

// General API rate limiting.
// A medicine portal makes several API calls while browsing and managing a cart,
// so the old 100-request/15-minute ceiling blocked normal customer activity.
// Keep a generous baseline; sensitive endpoints (admin login and password
// recovery) retain their own much stricter route-level limiters.
const configuredRateLimit = Number.parseInt(process.env.RATE_LIMIT_MAX, 10);
const generalApiRateLimit = Math.max(1000, Number.isFinite(configuredRateLimit) ? configuredRateLimit : 1000);
const limiter = rateLimit({
  windowMs: Number.parseInt(process.env.RATE_LIMIT_WINDOW, 10) || 15 * 60 * 1000,
  max: generalApiRateLimit,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'You have made too many requests. Please wait a little and try again.'
  }
});
app.use('/api/', limiter);

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || (process.env.NODE_ENV === 'production' ? (() => { throw new Error('SESSION_SECRET must be set in production'); })() : 'development-only-change-this-session-secret'),
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI || 'mongodb://localhost:27017/medicine_delivery_portal',
    ttl: 24 * 60 * 60 // 1 day
  }),
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 24 // 1 day
  }
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
app.use(compression());

// Logging middleware
app.use(morgan('combined'));

// Static files
app.use('/uploads', express.static(uploadsDir, {
  fallthrough: true,
  index: false,
  dotfiles: 'deny',
  maxAge: process.env.NODE_ENV === 'production' ? '1d' : 0
}));
app.use(express.static(frontendDir));

app.get('/api/health', (req, res) => {
  res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
    success: mongoose.connection.readyState === 1,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    message: mongoose.connection.readyState === 1 ? 'Application is ready' : 'Start MongoDB and verify MONGODB_URI in .env'
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/prescriptions', prescriptionRoutes);

// Frontend routes (for single page application)
app.get('/', (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

// Serve static HTML files
app.get('/login', (req, res) => {
  res.sendFile(path.join(frontendDir, 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(frontendDir, 'register.html'));
});

app.get('/medicines', (req, res) => {
  res.sendFile(path.join(frontendDir, 'medicines.html'));
});

app.get('/medicine-details/:id', (req, res) => {
  res.sendFile(path.join(frontendDir, 'medicine-details.html'));
});

app.get('/wishlist', (req, res) => {
  res.sendFile(path.join(frontendDir, 'wishlist.html'));
});

app.get('/checkout', (req, res) => {
  res.sendFile(path.join(frontendDir, 'checkout.html'));
});

app.get('/cart', (req, res) => {
  res.sendFile(path.join(frontendDir, 'cart.html'));
});

app.get('/checkout', (req, res) => {
  res.sendFile(path.join(frontendDir, 'checkout.html'));
});

app.get('/order-confirmed', (req, res) => {
  res.sendFile(path.join(frontendDir, 'order-confirmed.html'));
});

app.get('/my-orders', (req, res) => {
  res.sendFile(path.join(frontendDir, 'my-orders.html'));
});

app.get('/contact', (req, res) => {
  res.sendFile(path.join(frontendDir, 'contact.html'));
});

app.get('/profile', (req, res) => {
  res.sendFile(path.join(frontendDir, 'profile.html'));
});

app.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/');
  });
});

app.get('/admin', (req, res, next) => {
  // Every fresh visit/reload of the admin portal requires credentials again.
  if (req.session && req.session.adminId) {
    delete req.session.adminId;
    return req.session.save((err) => {
      if (err) return next(err);
      res.sendFile(path.join(frontendDir, 'admin.html'));
    });
  }
  res.sendFile(path.join(frontendDir, 'admin.html'));
});

app.get('/forgot-password', (req, res) => res.sendFile(path.join(frontendDir, 'forgot-password.html')));
app.get('/reset-password', (req, res) => res.sendFile(path.join(frontendDir, 'reset-password.html')));

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});

// Graceful shutdown
process.on('unhandledRejection', (err) => {
  console.log(`Unhandled Rejection: ${err}`);
  server.close(() => process.exit(1));
});

process.on('uncaughtException', (err) => {
  console.log(`Uncaught Exception: ${err}`);
  server.close(() => process.exit(1));
});