const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { isAuthenticated } = require('../middleware/auth');

// Create new order
router.post('/', isAuthenticated, orderController.createOrder);

// Get user's orders
router.get('/', isAuthenticated, orderController.getOrders);

// Get single order details
router.get('/:id', isAuthenticated, orderController.getOrderById);

// Get order tracking information
router.get('/:id/tracking', isAuthenticated, orderController.getTracking);

// Cancel order
router.delete('/:id', isAuthenticated, orderController.cancelOrder);

// Get order invoice
router.get('/:id/invoice', isAuthenticated, orderController.getInvoice);

module.exports = router;