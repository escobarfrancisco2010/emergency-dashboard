const express = require('express');
const router = express.Router();
const EmergencyController = require('../controllers/EmergencyController');

// Listar emergencias con paginación
router.get('/emergencies', EmergencyController.getEmergencies);

// Obtener estadísticas detalladas
router.get('/stats', EmergencyController.getStats);

// Obtener analíticas
router.get('/analytics', EmergencyController.getAnalytics);

module.exports = router;
