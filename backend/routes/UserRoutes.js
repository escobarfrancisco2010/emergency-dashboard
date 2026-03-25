const express = require('express');
const UserController = require('../controllers/UserController');
const { verifyToken, isAdmin, isAdminOrSupervisor } = require('../middleware/authMiddleware');

const router = express.Router();

// Todas las rutas de usuarios requieren autenticación y la mayoría administrador
router.use(verifyToken);

router.post('/change-password', UserController.changePassword);
router.post('/:id/reset-password', isAdmin, UserController.resetPassword);

router.route('/')
  .get(isAdmin, UserController.getAllUsers)
  .post(isAdmin, UserController.createUser);

// Rutas de Usuarios de la App Móvil (Accesibles por Admins y Supervisores)
router.get('/app-users', isAdminOrSupervisor, UserController.getAllAppUsers);
router.patch('/app-users/:id', isAdminOrSupervisor, UserController.updateAppUser);
router.delete('/app-users/:id', isAdminOrSupervisor, UserController.deleteAppUser);

router.route('/:id')
  .patch(isAdmin, UserController.updateUser)
  .delete(isAdmin, UserController.deleteUser);

module.exports = router;
