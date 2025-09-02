import React, { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { useUser } from '../contexts/UserContext';
import { getThemeClasses } from '../utils/themeUtils';
import { User, UserRole, ROLES, getRoleById, getUserPermissions } from '../types/User';

interface UserManagementProps {
  onBack?: () => void;
}

interface UserFormData {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone: string;
  department: string;
  isActive: boolean;
}

const UserManagement: React.FC<UserManagementProps> = ({ onBack }) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);
  const { 
    users, 
    currentUser, 
    createUser, 
    updateUser, 
    deleteUser, 
    toggleUserStatus,
    hasPermission,
    isLoading 
  } = useUser();

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [formData, setFormData] = useState<UserFormData>({
    username: '',
    email: '',
    firstName: '',
    lastName: '',
    role: 'viewer',
    phone: '',
    department: '',
    isActive: true
  });

  const [formErrors, setFormErrors] = useState<Partial<UserFormData>>({});

  // Verificar permisos
  const canCreateUsers = hasPermission('users.create');
  const canEditUsers = hasPermission('users.edit');
  const canDeleteUsers = hasPermission('users.delete');
  const canManageRoles = hasPermission('users.roles');

  // Filtrar usuarios
  const filteredUsers = users.filter(user => {
    const matchesSearch = 
      user.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'active' && user.isActive) ||
      (statusFilter === 'inactive' && !user.isActive);

    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleCreateUser = () => {
    setSelectedUser(null);
    setFormData({
      username: '',
      email: '',
      firstName: '',
      lastName: '',
      role: 'viewer',
      phone: '',
      department: '',
      isActive: true
    });
    setFormErrors({});
    setShowUserModal(true);
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setFormData({
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      phone: user.phone || '',
      department: user.department || '',
      isActive: user.isActive
    });
    setFormErrors({});
    setShowUserModal(true);
  };

  const validateForm = (): boolean => {
    const errors: Partial<UserFormData> = {};

    if (!formData.username.trim()) errors.username = 'Username requerido';
    if (!formData.email.trim()) errors.email = 'Email requerido';
    if (!formData.firstName.trim()) errors.firstName = 'Nombre requerido';
    if (!formData.lastName.trim()) errors.lastName = 'Apellido requerido';
    
    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      errors.email = 'Email inválido';
    }

    // Validar username único
    const existingUser = users.find(u => 
      u.username === formData.username && 
      (!selectedUser || u.id !== selectedUser.id)
    );
    if (existingUser) {
      errors.username = 'Username ya existe';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    try {
      if (selectedUser) {
        // Actualizar usuario existente
        await updateUser(selectedUser.id, {
          username: formData.username,
          email: formData.email,
          firstName: formData.firstName,
          lastName: formData.lastName,
          role: formData.role,
          phone: formData.phone || undefined,
          department: formData.department || undefined,
          isActive: formData.isActive
        });
      } else {
        // Crear nuevo usuario
        await createUser({
          username: formData.username,
          email: formData.email,
          firstName: formData.firstName,
          lastName: formData.lastName,
          role: formData.role,
          phone: formData.phone || undefined,
          department: formData.department || undefined,
          isActive: formData.isActive
        });
      }

      setShowUserModal(false);
    } catch (error) {
      console.error('Error al guardar usuario:', error);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await deleteUser(userId);
      setShowDeleteConfirm(null);
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
    }
  };

  const handleToggleStatus = async (userId: string) => {
    try {
      await toggleUserStatus(userId);
    } catch (error) {
      console.error('Error al cambiar estado:', error);
    }
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <span className="px-2 py-1 text-xs rounded-full bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100">
        Activo
      </span>
    ) : (
      <span className="px-2 py-1 text-xs rounded-full bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100">
        Inactivo
      </span>
    );
  };

  const getRoleBadge = (role: UserRole) => {
    const roleInfo = getRoleById(role);
    if (!roleInfo) return null;

    return (
      <span className={`px-2 py-1 text-xs rounded-full text-white ${roleInfo.color}`}>
        {roleInfo.icon} {roleInfo.name}
      </span>
    );
  };

  const formatLastLogin = (lastLogin?: string) => {
    if (!lastLogin) return 'Nunca';
    
    const date = new Date(lastLogin);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return 'Hace menos de 1 hora';
    if (diffHours < 24) return `Hace ${diffHours} horas`;
    if (diffDays < 7) return `Hace ${diffDays} días`;
    
    return date.toLocaleDateString('es-ES');
  };

  return (
    <div className={`space-y-8 p-8 ${classes.bgPrimary} rounded-2xl`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-3xl font-bold ${classes.textPrimary} mb-2`}>
            👥 Gestión de Usuarios
          </h1>
          <p className={`${classes.textSecondary}`}>
            Administra usuarios, roles y permisos del sistema
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          {canCreateUsers && (
            <button
              onClick={handleCreateUser}
              className="px-6 py-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors flex items-center space-x-2"
            >
              <span>+</span>
              <span>Nuevo Usuario</span>
            </button>
          )}

          {onBack && (
            <button
              onClick={onBack}
              className={`px-6 py-3 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} hover:${classes.bgTertiary} transition-all duration-200 flex items-center space-x-2`}
            >
              <span>←</span>
              <span>Volver</span>
            </button>
          )}
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Total Usuarios</p>
              <p className={`text-3xl font-bold ${classes.textPrimary}`}>{users.length}</p>
            </div>
            <div className="text-4xl">👥</div>
          </div>
        </div>

        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Usuarios Activos</p>
              <p className={`text-3xl font-bold text-green-500`}>
                {users.filter(u => u.isActive).length}
              </p>
            </div>
            <div className="text-4xl">✅</div>
          </div>
        </div>

        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Administradores</p>
              <p className={`text-3xl font-bold text-red-500`}>
                {users.filter(u => u.role === 'admin').length}
              </p>
            </div>
            <div className="text-4xl">👑</div>
          </div>
        </div>

        <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Conectados Hoy</p>
              <p className={`text-3xl font-bold text-blue-500`}>
                {users.filter(u => {
                  if (!u.lastLogin) return false;
                  const lastLogin = new Date(u.lastLogin);
                  const today = new Date();
                  return lastLogin.toDateString() === today.toDateString();
                }).length}
              </p>
            </div>
            <div className="text-4xl">🟢</div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className={`${classes.bgSecondary} rounded-2xl p-6 border ${classes.borderPrimary}`}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Buscar
            </label>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Nombre, usuario, email..."
              className={`w-full px-4 py-2 rounded-xl ${classes.bgTertiary} ${classes.textPrimary} border ${classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Rol
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as UserRole | 'all')}
              className={`w-full px-4 py-2 rounded-xl ${classes.bgTertiary} ${classes.textPrimary} border ${classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
            >
              <option value="all">Todos los roles</option>
              {ROLES.map(role => (
                <option key={role.id} value={role.id}>
                  {role.icon} {role.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Estado
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className={`w-full px-4 py-2 rounded-xl ${classes.bgTertiary} ${classes.textPrimary} border ${classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
            >
              <option value="all">Todos</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setRoleFilter('all');
                setStatusFilter('all');
              }}
              className={`w-full px-4 py-2 rounded-xl ${classes.bgTertiary} ${classes.textSecondary} hover:${classes.textPrimary} transition-colors`}
            >
              Limpiar Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Tabla de usuarios */}
      <div className={`${classes.bgSecondary} rounded-2xl border ${classes.borderPrimary} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={`${classes.bgTertiary}`}>
              <tr>
                <th className={`text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Usuario</th>
                <th className={`text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Rol</th>
                <th className={`text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Estado</th>
                <th className={`text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Último Acceso</th>
                <th className={`text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Departamento</th>
                <th className={`text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user, index) => (
                <tr 
                  key={user.id} 
                  className={`border-t ${classes.borderPrimary} hover:${classes.bgTertiary} transition-colors`}
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-3">
                      <div className="text-2xl">{user.avatar || '👤'}</div>
                      <div>
                        <div className={`font-medium ${classes.textPrimary}`}>
                          {user.firstName} {user.lastName}
                        </div>
                        <div className={`text-sm ${classes.textSecondary}`}>
                          @{user.username} • {user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    {getRoleBadge(user.role)}
                  </td>
                  <td className="py-4 px-6">
                    {getStatusBadge(user.isActive)}
                  </td>
                  <td className="py-4 px-6">
                    <span className={`text-sm ${classes.textSecondary}`}>
                      {formatLastLogin(user.lastLogin)}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`text-sm ${classes.textSecondary}`}>
                      {user.department || '-'}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-2">
                      {canEditUsers && (
                        <button
                          onClick={() => handleEditUser(user)}
                          className="px-3 py-1 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                        >
                          Editar
                        </button>
                      )}
                      
                      {canEditUsers && user.id !== currentUser?.id && (
                        <button
                          onClick={() => handleToggleStatus(user.id)}
                          className={`px-3 py-1 text-sm rounded-lg transition-colors ${
                            user.isActive 
                              ? 'bg-yellow-500 text-white hover:bg-yellow-600' 
                              : 'bg-green-500 text-white hover:bg-green-600'
                          }`}
                        >
                          {user.isActive ? 'Desactivar' : 'Activar'}
                        </button>
                      )}
                      
                      {canDeleteUsers && user.id !== currentUser?.id && (
                        <button
                          onClick={() => setShowDeleteConfirm(user.id)}
                          className="px-3 py-1 text-sm bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                        >
                          Eliminar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredUsers.length === 0 && (
            <div className={`text-center py-12 ${classes.textSecondary}`}>
              <div className="text-6xl mb-4">👤</div>
              <p className="text-lg">No se encontraron usuarios</p>
              <p className="text-sm">Intenta cambiar los filtros de búsqueda</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal de usuario */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${classes.bgPrimary} rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto`}>
            <div className="flex items-center justify-between mb-6">
              <h2 className={`text-2xl font-bold ${classes.textPrimary}`}>
                {selectedUser ? 'Editar Usuario' : 'Nuevo Usuario'}
              </h2>
              <button
                onClick={() => setShowUserModal(false)}
                className={`text-2xl ${classes.textSecondary} hover:${classes.textPrimary}`}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
                    Nombre *
                  </label>
                  <input
                    type="text"
                    value={formData.firstName}
                    onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                    className={`w-full px-4 py-2 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} border ${formErrors.firstName ? 'border-red-500' : classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  />
                  {formErrors.firstName && (
                    <p className="text-red-500 text-sm mt-1">{formErrors.firstName}</p>
                  )}
                </div>

                <div>
                  <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
                    Apellido *
                  </label>
                  <input
                    type="text"
                    value={formData.lastName}
                    onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                    className={`w-full px-4 py-2 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} border ${formErrors.lastName ? 'border-red-500' : classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  />
                  {formErrors.lastName && (
                    <p className="text-red-500 text-sm mt-1">{formErrors.lastName}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
                    Username *
                  </label>
                  <input
                    type="text"
                    value={formData.username}
                    onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                    className={`w-full px-4 py-2 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} border ${formErrors.username ? 'border-red-500' : classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  />
                  {formErrors.username && (
                    <p className="text-red-500 text-sm mt-1">{formErrors.username}</p>
                  )}
                </div>

                <div>
                  <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
                    Email *
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                    className={`w-full px-4 py-2 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} border ${formErrors.email ? 'border-red-500' : classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  />
                  {formErrors.email && (
                    <p className="text-red-500 text-sm mt-1">{formErrors.email}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    className={`w-full px-4 py-2 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} border ${classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  />
                </div>

                <div>
                  <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
                    Departamento
                  </label>
                  <input
                    type="text"
                    value={formData.department}
                    onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                    className={`w-full px-4 py-2 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} border ${classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
                    Rol *
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData(prev => ({ ...prev, role: e.target.value as UserRole }))}
                    disabled={!canManageRoles}
                    className={`w-full px-4 py-2 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} border ${classes.borderPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500 ${!canManageRoles ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {ROLES.map(role => (
                      <option key={role.id} value={role.id}>
                        {role.icon} {role.name} - {role.description}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                    />
                    <span className={`text-sm font-medium ${classes.textPrimary}`}>
                      Usuario activo
                    </span>
                  </label>
                </div>
              </div>

              {/* Mostrar permisos del rol seleccionado */}
              <div className={`p-4 rounded-xl ${classes.bgTertiary} border ${classes.borderPrimary}`}>
                <h3 className={`text-lg font-semibold ${classes.textPrimary} mb-3`}>
                  Permisos del Rol: {getRoleById(formData.role)?.name}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {getUserPermissions(formData.role).map(permission => (
                    <div key={permission.id} className="flex items-center space-x-2">
                      <span className="text-green-500">✓</span>
                      <span className={`text-sm ${classes.textSecondary}`}>
                        {permission.name}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-4 pt-4">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className={`px-6 py-2 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} hover:${classes.bgTertiary} transition-colors`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-6 py-2 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors disabled:opacity-50"
                >
                  {isLoading ? 'Guardando...' : (selectedUser ? 'Actualizar' : 'Crear')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de confirmación de eliminación */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className={`${classes.bgPrimary} rounded-2xl p-6 w-full max-w-md`}>
            <div className="text-center">
              <div className="text-6xl mb-4">⚠️</div>
              <h2 className={`text-2xl font-bold ${classes.textPrimary} mb-4`}>
                Confirmar Eliminación
              </h2>
              <p className={`${classes.textSecondary} mb-6`}>
                ¿Estás seguro de que deseas eliminar este usuario? Esta acción no se puede deshacer.
              </p>
              <div className="flex items-center justify-center space-x-4">
                <button
                  onClick={() => setShowDeleteConfirm(null)}
                  className={`px-6 py-2 rounded-xl ${classes.bgSecondary} ${classes.textPrimary} hover:${classes.bgTertiary} transition-colors`}
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleDeleteUser(showDeleteConfirm)}
                  disabled={isLoading}
                  className="px-6 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50"
                >
                  {isLoading ? 'Eliminando...' : 'Eliminar'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagement;
