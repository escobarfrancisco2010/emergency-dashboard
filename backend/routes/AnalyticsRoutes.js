const express = require('express');
const AnalyticsController = require('../controllers/AnalyticsController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Todas las rutas de analíticas requieren autenticación
router.use(verifyToken);

router.get('/dashboard', AnalyticsController.getDashboardData);

module.exports = router;
