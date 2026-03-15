const express = require('express');
const AnalyticsController = require('../controllers/AnalyticsController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Todas las rutas de analíticas requieren autenticación
router.use(authMiddleware);

router.get('/dashboard', AnalyticsController.getDashboardData);

module.exports = router;
