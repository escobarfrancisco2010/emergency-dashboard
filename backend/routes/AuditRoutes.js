const express = require('express');
const router = express.Router();
const AuditModel = require('../models/AuditModel');
const logger = require('../services/LoggerService');
const { verifyToken, isAdminOrSupervisor } = require('../middleware/authMiddleware');

// Endpoint para obtener logs (solo admin/supervisor)
router.get('/', verifyToken, isAdminOrSupervisor, async (req, res) => {
  logger.info(`📥 Solicitud recibida en GET /api/audit con filtros: ${JSON.stringify(req.query)}`);
  try {
    const { userId, action, resource, success, dateFrom, dateTo, page, limit } = req.query;
    
    const filters = {
      userId,
      action,
      resource,
      success,
      dateFrom,
      dateTo
    };

    const logs = await AuditModel.getAll(
      filters, 
      parseInt(limit) || 50, 
      parseInt(page) || 1
    );

    const stats = await AuditModel.getStats();

    res.json({
      success: true,
      data: logs,
      stats
    });
  } catch (error) {
    logger.error('❌ Error en GET /api/audit:', error);
    
    if (error.code === 'INDEX_REQUIRED') {
      return res.status(400).json({ 
        success: false, 
        error: 'Se requiere crear un índice en Firebase para usar estos filtros combinados.',
        indexLink: error.indexLink
      });
    }

    res.status(500).json({ success: false, error: 'Error al obtener logs de auditoría' });
  }
});

// Endpoint para obtener estadísticas rápidas
router.get('/stats', verifyToken, isAdminOrSupervisor, async (req, res) => {
  try {
    const stats = await AuditModel.getStats();
    res.json({ success: true, data: stats });
  } catch (error) {
    logger.error('❌ Error en GET /api/audit/stats:', error);
    res.status(500).json({ success: false, error: 'Error al obtener estadísticas de auditoría' });
  }
});

module.exports = router;
