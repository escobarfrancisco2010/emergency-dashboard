const express = require('express');
const UserController = require('../controllers/UserController');
const authMiddleware = require('../middleware/authMiddleware');

const router = express.Router();

// Todas las rutas de usuarios requieren autenticación y rol admin
router.use(authMiddleware);

router.post('/change-password', UserController.changePassword);
router.post('/:id/reset-password', UserController.resetPassword);

router.route('/')
  .get(UserController.getAllUsers)
  .post(UserController.createUser);

router.route('/:id')
  .patch(UserController.updateUser)
  .delete(UserController.deleteUser);

module.exports = router;
