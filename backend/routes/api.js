const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const analyticsController = require('../controllers/analyticsController');

// --- Order & Checkout Routes ---
router.post('/checkout', orderController.processCheckout);

// --- Analytics & Dashboard Routes ---
router.get('/analytics/expiry-risk', analyticsController.getExpiryRisk);
router.get('/analytics/low-stock', analyticsController.getLowStockAlerts);
router.get('/analytics/consumption-trends', analyticsController.getConsumptionTrends);

module.exports = router;
