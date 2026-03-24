const SettingsModel = require('../models/SettingsModel');
const catchAsync = require('../utils/catchAsync');
const logger = require('../services/LoggerService');

class SettingsController {
  static getSettings = catchAsync(async (req, res, next) => {
    const settings = await SettingsModel.getAll();
    res.status(200).json({
      success: true,
      data: settings
    });
  });

  static getSetting = catchAsync(async (req, res, next) => {
    const { key } = req.params;
    const value = await SettingsModel.get(key);
    res.status(200).json({
      success: true,
      data: { [key]: value }
    });
  });

  static updateSetting = catchAsync(async (req, res, next) => {
    const { key } = req.params;
    const { value } = req.body;

    if (value === undefined) {
      return res.status(400).json({ success: false, error: 'El valor es requerido' });
    }

    await SettingsModel.set(key, value);
    logger.info(`⚙️ Configuración actualizada: ${key} = ${value}`);

    res.status(200).json({
      success: true,
      message: 'Configuración actualizada correctamente',
      data: { [key]: value }
    });
  });
}

module.exports = SettingsController;
