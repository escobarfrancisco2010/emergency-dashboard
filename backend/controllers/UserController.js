const AdminModel = require('../models/AdminModel');
const UserModel = require('../models/UserModel');
const AuditModel = require('../models/AuditModel');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/AppError');
const logger = require('../services/LoggerService');
const bcrypt = require('bcryptjs');
const EmergencyService = require('../services/EmergencyService');

class UserController {
  static getAllUsers = catchAsync(async (req, res, next) => {
    const users = await AdminModel.getAll();
    
    // Quitar contraseñas por seguridad
    const safeUsers = users.map(user => {
      const { password, ...safeUser } = user;
      return safeUser;
    });

    res.json({
      success: true,
      results: safeUsers.length,
      data: safeUsers
    });
  });

  static createUser = catchAsync(async (req, res, next) => {
    const { username, password, role, firstName, lastName, email, phone, department } = req.body;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;

    if (!username || !password) {
      return next(new AppError('Username y contraseña son obligatorios', 400));
    }

    const existing = await AdminModel.findByUsername(username);
    if (existing) {
      return next(new AppError('El nombre de usuario ya existe', 400));
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = await AdminModel.create(username, hashedPassword, role || 'admin');
    
    // Guardar metadatos adicionales en el documento del usuario
    await AdminModel.update(userId, {
      firstName: firstName || '',
      lastName: lastName || '',
      email: email || '',
      phone: phone || '',
      department: department || '',
      isActive: true,
      avatar: role === 'admin' ? '👑' : '👨‍💻'
    });

    await AuditModel.create({
      userId: req.user.id,
      username: req.user.username,
      action: 'user_created',
      resource: 'users',
      details: `Usuario creado: ${username} (${role || 'admin'})`,
      success: true,
      ipAddress
    });

    res.status(201).json({
      success: true,
      data: { id: userId, username, role: role || 'admin' }
    });
  });

  static updateUser = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const data = req.body;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;

    // No permitir cambiar la contraseña por aquí por ahora
    delete data.password;

    const updatedUser = await AdminModel.update(id, data);

    await AuditModel.create({
      userId: req.user.id,
      username: req.user.username,
      action: 'user_updated',
      resource: 'users',
      details: `Usuario actualizado: ${updatedUser.username}`,
      success: true,
      ipAddress
    });

    res.json({
      success: true,
      data: updatedUser
    });
  });

  static deleteUser = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    
    // No permitir que un usuario se borre a sí mismo (opcional pero recomendado)
    if (id === req.user.id) {
      return next(new AppError('No puedes eliminar tu propia cuenta', 400));
    }

    const userToDelete = await AdminModel.findById(id);
    await AdminModel.delete(id);

    await AuditModel.create({
      userId: req.user.id,
      username: req.user.username,
      action: 'user_deleted',
      resource: 'users',
      details: `Usuario eliminado: ${userToDelete ? userToDelete.username : id}`,
      success: true,
      ipAddress
    });

    res.json({
      success: true,
      message: 'Usuario eliminado exitosamente'
    });
  });

  /**
   * Cambiar contraseña del usuario actual
   */
  static changePassword = catchAsync(async (req, res, next) => {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;

    if (!currentPassword || !newPassword) {
      return next(new AppError('Contraseña actual y nueva son obligatorias', 400));
    }

    const user = await AdminModel.findById(userId);
    if (!user) {
      return next(new AppError('Usuario no encontrado', 404));
    }

    // Verificar contraseña actual
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      await AuditModel.create({
        userId: req.user.id,
        username: req.user.username,
        action: 'user_updated',
        resource: 'security',
        details: 'Intento fallido de cambio de contraseña (actual incorrecta)',
        success: false,
        ipAddress
      });
      return next(new AppError('La contraseña actual es incorrecta', 401));
    }

    // Hashear y actualizar nueva contraseña
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await AdminModel.update(userId, { password: hashedNewPassword });

    await AuditModel.create({
      userId: req.user.id,
      username: req.user.username,
      action: 'user_updated',
      resource: 'security',
      details: 'Contraseña actualizada exitosamente por el usuario',
      success: true,
      ipAddress
    });

    res.json({
      success: true,
      message: 'Contraseña actualizada exitosamente'
    });
  });

  /**
   * Resetear contraseña de cualquier usuario (Solo Admin)
   */
  static resetPassword = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const { newPassword } = req.body;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;

    if (!newPassword) {
      return next(new AppError('La nueva contraseña es obligatoria', 400));
    }

    const user = await AdminModel.findById(id);
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);
    await AdminModel.update(id, { password: hashedNewPassword });

    await AuditModel.create({
      userId: req.user.id,
      username: req.user.username,
      action: 'user_updated',
      resource: 'security',
      details: `Contraseña reseteada por administrador para usuario: ${user ? user.username : id}`,
      success: true,
      ipAddress
    });

    res.json({
      success: true,
      message: 'Contraseña reseteada exitosamente'
    });
  });
  /**
   * Obtener todos los usuarios de la App (Colección 'users')
   */
  static getAllAppUsers = catchAsync(async (req, res, next) => {
    const users = await UserModel.getAll();
    
    // Normalizar para que el frontend no tenga problemas si faltan campos
    const normalizedUsers = users.map(u => {
      // Manejar fechas de Firestore (Timestamps)
      // Buscar en múltiples campos comunes de registro
      let registro = u.createdAt || u.registrationDate || u.profile?.createdAt || 
                    u.userProfile?.createdAt || u.metadata?.createdAt || 
                    u.created_at || u.timestamp || null;

      if (registro && typeof registro.toDate === 'function') {
        registro = registro.toDate().toISOString();
      } else if (registro && registro._seconds) {
        // Formato alternativo de Timestamp serializado
        registro = new Date(registro._seconds * 1000).toISOString();
      } else if (registro && typeof registro === 'string' && !isNaN(Date.parse(registro))) {
        // Ya es un string de fecha válido
        registro = new Date(registro).toISOString();
      }

      return {
        ...u,
        firstName: u.firstName || u.profile?.firstName || u.userProfile?.firstName || u.fullName?.split(' ')[0] || u.userProfile?.fullName?.split(' ')[0] || 'Usuario',
        lastName: u.lastName || u.profile?.lastName || u.userProfile?.lastName || u.fullName?.split(' ').slice(1).join(' ') || u.userProfile?.fullName?.split(' ').slice(1).join(' ') || '',
        email: u.email || u.userProfile?.email || u.profile?.email || '',
        dni: u.dni || u.profile?.dni || u.userProfile?.dni || u.profile?.documentNumber || 'N/A',
        createdAt: registro,
        isActive: u.isActive !== undefined ? u.isActive : true,
        role: 'app_user'
      };
    });

    res.json({
      success: true,
      results: normalizedUsers.length,
      data: normalizedUsers
    });
  });

  /**
   * Actualizar usuario de la App
   */
  static updateAppUser = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const data = req.body;
    const ipAddress = req.ip || req.headers['x-forwarded-for'] || req.connection.remoteAddress;

    const updatedUser = await UserModel.update(id, data);

    await AuditModel.create({
      userId: req.user.id,
      username: req.user.username,
      action: 'app_user_updated',
      resource: 'users_app',
      details: `Usuario de app actualizado: ${id}`,
      success: true,
      ipAddress
    });

    res.json({
      success: true,
      data: updatedUser
    });
  });

  /**
   * Eliminar usuario de la App
   */
  static deleteAppUser = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const { force } = req.query;

    logger.info(`🚮 [DELETE ATTEMPT] Request to delete app user ${id} (force=${force})`);

    // Verificar si tiene emergencias relacionadas (seguridad dual: SQLite + Firebase)
    const emergencyService = require('../services/EmergencyService');
    const emergencyCount = await emergencyService.countUserEmergencies(id);
    
    if (emergencyCount > 0 && force !== 'true') {
      return res.status(409).json({
        success: false,
        code: 'HAS_EMERGENCIES',
        message: `El usuario tiene ${emergencyCount} emergencias relacionadas en el historial (Local/Firebase).`,
        count: emergencyCount
      });
    }

    await UserModel.delete(id);
    
    res.json({
      success: true,
      message: 'Usuario de App eliminado exitosamente'
    });
  });
}

module.exports = UserController;
