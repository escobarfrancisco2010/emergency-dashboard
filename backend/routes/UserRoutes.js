const express = require('express');
const UserController = require('../controllers/UserController');
const { verifyToken, isAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// Todas las rutas de usuarios requieren autenticación y la mayoría administrador
router.use(verifyToken);

router.post('/change-password', UserController.changePassword);
router.post('/:id/reset-password', isAdmin, UserController.resetPassword);

router.route('/')
  .get(isAdmin, UserController.getAllUsers)
  .post(isAdmin, UserController.createUser);

router.route('/:id')
  .patch(isAdmin, UserController.updateUser)
  .delete(isAdmin, UserController.deleteUser);

module.exports = router;
