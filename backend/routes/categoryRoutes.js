const express = require('express');
const router = express.Router();
const medicineController = require('../controllers/medicineController');

// Get all categories
router.get('/', medicineController.getCategories);

// Get medicines by category
router.get('/:name', medicineController.getMedicinesByCategory);

module.exports = router;