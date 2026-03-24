const express = require('express');
const router = express.Router();
const SettingsController = require('../controllers/SettingsController');
const { verifyToken, isAdminOrSupervisor } = require('../middleware/authMiddleware');

router.use(verifyToken);

router.get('/', isAdminOrSupervisor, SettingsController.getSettings);
router.get('/:key', isAdminOrSupervisor, SettingsController.getSetting);
router.put('/:key', isAdminOrSupervisor, SettingsController.updateSetting);

module.exports = router;
