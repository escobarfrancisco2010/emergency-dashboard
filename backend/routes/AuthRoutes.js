const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const { verifyToken } = require('../middleware/authMiddleware');

// Login de administrador
router.post('/login', AuthController.login);

// Verificar token (usado por el frontend para validar sesión)
router.get('/verify', verifyToken, AuthController.verifyToken);

module.exports = router;
