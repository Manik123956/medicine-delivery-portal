const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const { isAuthenticated } = require('../middleware/auth');

// Get user profile
router.get('/', isAuthenticated, profileController.getProfile);

// Update user profile
router.put('/', isAuthenticated, profileController.updateProfile);

// Change password
router.put('/password', isAuthenticated, profileController.changePassword);

// Get addresses
router.get('/addresses', isAuthenticated, profileController.getAddresses);

// Add address
router.post('/addresses', isAuthenticated, profileController.addAddress);

// Update address
router.put('/addresses/:addressId', isAuthenticated, profileController.updateAddress);

// Delete address
router.delete('/addresses/:addressId', isAuthenticated, profileController.deleteAddress);

// Get wishlist
router.get('/wishlist', isAuthenticated, profileController.getWishlist);

// Get cart
router.get('/cart', isAuthenticated, profileController.getCart);

module.exports = router;