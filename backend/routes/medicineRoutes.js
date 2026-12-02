const express = require('express');
const router = express.Router();
const medicineController = require('../controllers/medicineController');

// Get featured medicines
router.get('/featured', medicineController.getFeaturedMedicines);

// Get popular medicines
router.get('/popular', medicineController.getPopularMedicines);

// Get all categories
router.get('/categories', medicineController.getCategories);

// Get medicines by category
router.get('/category/:name', medicineController.getMedicinesByCategory);

// Get low stock medicines
router.get('/low-stock', medicineController.getLowStockMedicines);

// Get medicines expiring soon
router.get('/expiring-soon', medicineController.getExpiringSoon);

// Search medicines
router.get('/search', medicineController.searchMedicines);

// Get all medicines
router.get('/', medicineController.getAllMedicines);

// Get medicine by ID
router.get('/:id', medicineController.getMedicineById);


module.exports = router;