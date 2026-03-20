const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'emergency_dashboard_secret_key_2024';
const AppError = require('../utils/AppError');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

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

const isAdminOrSupervisor = (req, res, next) => {
  if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'supervisor')) {
    return next(new AppError('Acceso denegado. Se requieren permisos de administrador o supervisor.', 403));
  }
  next();
};

const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return next(new AppError('Acceso denegado. Se requieren permisos de administrador.', 403));
  }
  next();
};

module.exports = {
  verifyToken,
  isAdminOrSupervisor,
  isAdmin
};
