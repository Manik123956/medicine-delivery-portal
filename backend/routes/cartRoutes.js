const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const { isAuthenticated } = require('../middleware/auth');

// Get cart
router.get('/', isAuthenticated, cartController.getCart);

// Add item to cart
router.post('/add', isAuthenticated, cartController.addToCart);

// Update cart item quantity
router.put('/update/:medicineId', isAuthenticated, cartController.updateCartItem);

// Remove item from cart
router.delete('/remove/:medicineId', isAuthenticated, cartController.removeFromCart);

// Clear cart
router.delete('/clear', isAuthenticated, cartController.clearCart);

// Get cart item count
router.get('/count', isAuthenticated, cartController.getCartCount);

module.exports = router;