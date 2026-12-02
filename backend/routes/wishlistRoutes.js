const express = require('express');
const router = express.Router();
const wishlistController = require('../controllers/wishlistController');
const { isAuthenticated } = require('../middleware/auth');

// Get wishlist
router.get('/', isAuthenticated, wishlistController.getWishlist);

// Add item to wishlist
router.post('/add', isAuthenticated, wishlistController.addToWishlist);

// Remove item from wishlist
router.delete('/remove/:medicineId', isAuthenticated, wishlistController.removeFromWishlist);

// Move item to cart
router.post('/move-to-cart/:medicineId', isAuthenticated, wishlistController.moveToCart);

// Clear wishlist
router.delete('/clear', isAuthenticated, wishlistController.clearWishlist);

module.exports = router;