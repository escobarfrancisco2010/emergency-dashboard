const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'emergency_dashboard_secret_key_2024';

const AppError = require('../utils/AppError');

const authMiddleware = (req, res, next) => {
  // Obtener el token del header Authorization
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Formato: "Bearer TOKEN"

  if (!token) {
    return next(new AppError('Acceso denegado. Token no proporcionado.', 401));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    return next(new AppError('Token inválido o expirado.', 403));
  }
};

module.exports = authMiddleware;
