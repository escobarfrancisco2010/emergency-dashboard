const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const AdminModel = require('../models/AdminModel');
const AuditModel = require('../models/AuditModel');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');

const JWT_SECRET = process.env.JWT_SECRET || 'emergency_dashboard_secret_key_2024';

class AuthController {
  static login = catchAsync(async (req, res, next) => {
    const { username, password } = req.body;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;

    if (!username || !password) {
      return next(new AppError('Usuario y contraseña son requeridos', 400));
    }

    const admin = await AdminModel.findByUsername(username);
    if (!admin) {
      await AuditModel.create({
        userId: 'system',
        username: username,
        action: 'user_login',
        resource: 'authentication',
        details: `Intento de login fallido: Usuario no encontrado (${username})`,
        success: false,
        ipAddress
      });
      return next(new AppError('Credenciales inválidas', 401));
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      await AuditModel.create({
        userId: admin.id,
        username: admin.username,
        action: 'user_login',
        resource: 'authentication',
        details: `Intento de login fallido: Contraseña incorrecta para ${username}`,
        success: false,
        ipAddress
      });
      return next(new AppError('Credenciales inválidas', 401));
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username, role: admin.role },
      JWT_SECRET,
      { expiresIn: '8h' }
    );

    await AuditModel.create({
      userId: admin.id,
      username: admin.username,
      action: 'user_login',
      resource: 'authentication',
      details: 'Inicio de sesión exitoso',
      success: true,
      ipAddress
    });

    res.json({
      success: true,
      token,
      user: {
        username: admin.username,
        role: admin.role
      }
    });
  });

  static verifyToken = catchAsync(async (req, res) => {
    // Si el middleware de auth pasó, el usuario está verificado
    res.json({ success: true, valid: true, user: req.user });
  });
}

module.exports = AuthController;
