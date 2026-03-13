const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const authMiddleware = require('../middleware/authMiddleware');

// Login de administrador
router.post('/login', AuthController.login);

// Verificar token (usado por el frontend para validar sesión)
router.get('/verify', authMiddleware, AuthController.verifyToken);

module.exports = router;
