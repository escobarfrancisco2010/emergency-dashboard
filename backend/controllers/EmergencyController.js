const emergencyService = require('../services/EmergencyService');
const catchAsync = require('../utils/catchAsync');

class EmergencyController {
  static getEmergencies = catchAsync(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const emergencies = await emergencyService.getAllEmergencies(page, limit);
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
