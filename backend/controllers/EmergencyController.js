const emergencyService = require('../services/EmergencyService');
const catchAsync = require('../utils/catchAsync');

class EmergencyController {
  static getEmergencies = catchAsync(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    // Capturar filtros adicionales
    const filters = {
      status: req.query.status,
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      searchTerm: req.query.searchTerm,
      sortBy: req.query.sortBy,
      sortOrder: req.query.sortOrder,
      onlyWithLocation: req.query.onlyWithLocation
    };

    const emergencies = await emergencyService.getAllEmergencies(page, limit, filters);
    const stats = await emergencyService.getStats();
    res.json({ emergencies, stats });
  });

  static getStats = catchAsync(async (req, res) => {
    const stats = await emergencyService.getStats();
    res.json(stats);
  });

  static getAnalytics = catchAsync(async (req, res) => {
    const days = parseInt(req.query.days) || 30;
    const analytics = await emergencyService.getAnalytics(days);
    res.json(analytics);
  });
}

module.exports = EmergencyController;
