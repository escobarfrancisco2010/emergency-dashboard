import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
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
    changePassword,
    resetUserPassword,
    hasPermission,
    isLoading
  } = useUser();

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [showPasswordModal, setShowPasswordModal] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');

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

  // Dropdown states
  const [openActionMenuId, setOpenActionMenuId] = useState<string | null>(null);
  const [menuAnchorRect, setMenuAnchorRect] = useState<{ top: number, left: number, width: number, height: number } | null>(null);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.action-menu-container') && !target.closest('.portal-dropdown-menu')) {
        setOpenActionMenuId(null);
        setMenuAnchorRect(null);
      }
    };

    const handleScroll = () => {
      setOpenActionMenuId(null);
      setMenuAnchorRect(null);
    };

    document.addEventListener('click', handleGlobalClick);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, []);

  // Verificar permisos
  const canCreateUsers = hasPermission('users.create');
  const canEditUsers = hasPermission('users.edit');
  const canDeleteUsers = hasPermission('users.delete');

  // Filtrar usuarios
  const filteredUsers = users.filter(user => {
    const matchesSearch =
      (user.firstName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.lastName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.email || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesStatus = statusFilter === 'all' ||
      (statusFilter === 'active' && user.isActive) ||
      (statusFilter === 'inactive' && !user.isActive);

    return matchesSearch && matchesRole && matchesStatus;
  });

  const handleResetPassword = async () => {
    if (!showPasswordModal || !newPassword.trim()) return;

    try {
      await resetUserPassword(showPasswordModal.id, newPassword);
      // Opcional: mostrar notificación de éxito
      setShowPasswordModal(null);
      setNewPassword('');
    } catch (err) {
      console.error('Error reseteando password:', err);
    }
  };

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
      email: user.email || '',
      firstName: user.firstName || '',
      lastName: user.lastName || '',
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
      <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded-full border transition-all duration-300 ${isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>
        Activo
      </span>
    ) : (
      <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded-full border transition-all duration-300 ${isDarkMode ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-red-50 text-red-600 border-red-100'}`}>
        Inactivo
      </span>
    );
  };

  const getRoleBadge = (role: UserRole) => {
    const roleInfo = getRoleById(role);
    if (!roleInfo) return null;

    return (
      <span className={`px-2 py-1 text-xs rounded-full text-white ${roleInfo.color}`}>
        {roleInfo.name}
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
    <div className={`space-y-6 sm:space-y-8 p-4 sm:p-8 animate-fade-in`}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <h1 className={`text-2xl sm:text-3xl font-bold ${classes.textPrimary} mb-2 flex items-center gap-3`}>
            <span className="shrink-0">👥</span>
            <span>Gestión de Usuarios</span>
          </h1>
          <p className={`text-xs sm:text-sm ${classes.textSecondary}`}>
            Administra usuarios, roles y permisos del sistema
          </p>
        </div>

        <div className="flex items-center space-x-3 w-full sm:w-auto">
          {canCreateUsers && (
            <button
              onClick={handleCreateUser}
              className="flex-1 sm:flex-none px-4 sm:px-6 py-2.5 sm:py-3 bg-blue-500 text-white rounded-xl hover:bg-blue-600 transition-colors flex items-center justify-center space-x-2 text-sm sm:text-base shadow-lg shadow-blue-500/20"
            >
              <span className="text-xl leading-none">+</span>
              <span className="font-semibold">Nuevo</span>
            </button>
          )}

          {onBack && (
            <button
              onClick={onBack}
              className={`flex-1 sm:flex-none px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl backdrop-blur-md transition-all duration-300 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-slate-100 border-slate-200 hover:bg-slate-200'} ${classes.textPrimary} flex items-center justify-center space-x-2 text-sm sm:text-base`}
            >
              <span className="text-lg leading-none">←</span>
              <span className="font-medium">Volver</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-6">
        {[
          { label: 'Total', value: users.length, icon: '👥', color: 'blue' },
          { label: 'Activos', value: users.filter(u => u.isActive).length, icon: '✅', color: 'green' },
          { label: 'Admins', value: users.filter(u => u.role === 'admin').length, icon: '👑', color: 'red' },
          {
            label: 'Hoy', value: users.filter(u => {
              if (!u.lastLogin) return false;
              const lastLogin = new Date(u.lastLogin);
              const today = new Date();
              return lastLogin.toDateString() === today.toDateString();
            }).length, icon: '🟢', color: 'blue'
          }
        ].map((stat, i) => (
          <div key={i} className={`backdrop-blur-3xl rounded-2xl sm:rounded-3xl p-4 sm:p-6 border shadow-lg transition-all duration-500 hover:scale-[1.02] ${isDarkMode
            ? 'bg-white/[0.01] border-white/5 shadow-black/20'
            : 'bg-white/30 border-white/40 shadow-slate-200/40'
            }`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className={`text-[10px] sm:text-sm uppercase tracking-wider font-bold ${classes.textSecondary} mb-1`}>{stat.label}</p>
                <p className={`text-2xl sm:text-3xl font-black ${stat.color === 'red' ? 'text-red-500' : stat.color === 'green' ? 'text-green-500' : classes.textPrimary}`}>
                  {stat.value}
                </p>
              </div>
              <div className="text-3xl sm:text-4xl opacity-50">{stat.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className={`backdrop-blur-3xl rounded-2xl sm:rounded-3xl p-4 sm:p-6 border shadow-lg ${isDarkMode
        ? 'bg-white/[0.01] border-white/5 shadow-black/20'
        : 'bg-white/30 border-white/40 shadow-slate-200/40'
        }`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <label className={`block text-[10px] font-bold uppercase tracking-widest ${classes.textSecondary} px-1`}>
              BÚSQUEDA
            </label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">🔍</span>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Nombre, usuario..."
                className={`w-full pl-9 pr-4 py-2.5 rounded-xl backdrop-blur-md ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-sm`}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className={`block text-[10px] font-bold uppercase tracking-widest ${classes.textSecondary} px-1`}>
              ROL SISTEMA
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as UserRole | 'all')}
              className={`w-full px-4 py-2.5 rounded-xl backdrop-blur-md ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-sm appearance-none cursor-pointer`}
            >
              <option value="all">Todos los roles</option>
              {ROLES.map(role => (
                <option key={role.id} value={role.id}>
                  {role.icon} {role.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className={`block text-[10px] font-bold uppercase tracking-widest ${classes.textSecondary} px-1`}>
              ESTADO CUENTA
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className={`w-full px-4 py-2.5 rounded-xl backdrop-blur-md border transition-all duration-200 ${isDarkMode ? 'bg-white/5 border-white/10 text-white hover:bg-white/10' : 'bg-white/60 border-slate-200 text-slate-900 hover:bg-white/60'} focus:outline-none focus:ring-2 focus:ring-blue-500/50 text-sm appearance-none cursor-pointer`}
            >
              <option value="all">Todos los estados</option>
              <option value="active">✓ Activos</option>
              <option value="inactive">✕ Inactivos</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchTerm('');
                setRoleFilter('all');
                setStatusFilter('all');
              }}
              className={`w-full px-4 py-2.5 rounded-xl backdrop-blur-md transition-all duration-300 font-bold text-xs uppercase tracking-widest ${isDarkMode ? 'bg-white/[0.05] border border-white/5 hover:bg-white/[0.1] text-blue-400' : 'bg-slate-100 hover:bg-slate-200 text-blue-600'} active:scale-95`}
            >
              LIMPIAR FILTROS
            </button>
          </div>
        </div>
      </div>

      {/* Tabla de usuarios (Responsiva) */}
      <div className={`backdrop-blur-3xl rounded-[2rem] border shadow-2xl overflow-hidden ${isDarkMode
        ? 'bg-white/[0.01] border-white/5 shadow-black/40'
        : 'bg-white/30 border-white/40 shadow-slate-200/40'
        }`}>
        {/* Vista Desktop (Tabla) */}
        <div className="hidden lg:block overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-full table-fixed">
            <thead className={`${isDarkMode ? 'bg-white/[0.02]' : 'bg-slate-50/50'}`}>
              <tr>
                <th className={`w-1/3 text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Usuario</th>
                <th className={`w-32 text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Rol</th>
                <th className={`w-32 text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Estado</th>
                <th className={`w-40 text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Último Acceso</th>
                <th className={`w-32 text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Departamento</th>
                <th className={`w-48 text-left py-4 px-6 ${classes.textPrimary} font-semibold`}>Acciones</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDarkMode ? 'divide-white/10' : 'divide-slate-100'}`}>
              {filteredUsers.map((user, index) => (
                <tr
                  key={user.id}
                  className={`border-t transition-colors ${isDarkMode ? 'border-white/5 hover:bg-white/[0.02]' : 'border-slate-50 hover:bg-slate-50/50'}`}
                >
                  <td className="py-4 px-6">
                    <div className="flex items-center space-x-4">
                      <div className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-full text-slate-400 border border-white/5 ${isDarkMode ? 'bg-white/5' : 'bg-slate-100'}`}>
                        {user.avatar ? (
                          <span className="text-xl leading-none">{user.avatar}</span>
                        ) : (
                          <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
                        )}
                      </div>
                      <div className="overflow-hidden">
                        <div className={`font-medium ${classes.textPrimary} truncate leading-tight`}>
                          {user.firstName} {user.lastName}
                        </div>
                        <div className={`text-sm ${classes.textSecondary} truncate`}>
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
                  <td className="py-4 px-6 text-right">
                    <div className="relative inline-block text-left action-menu-container">
                      <button
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          if (openActionMenuId === user.id) {
                            setOpenActionMenuId(null);
                            setMenuAnchorRect(null);
                          } else {
                            setOpenActionMenuId(user.id);
                            setMenuAnchorRect({
                              top: rect.top,
                              left: rect.left,
                              width: rect.width,
                              height: rect.height
                            });
                          }
                        }}
                        className={`p-2 rounded-xl transition-all duration-200 border border-transparent 
                          ${openActionMenuId === user.id ? `bg-blue-500/10 border-blue-500/20 text-blue-400` : `hover:${classes.bgTertiary} ${classes.textSecondary} hover:text-white`}`}
                        title="Opciones"
                      >
                        <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                        </svg>
                      </button>

                      {/* Dropdown Menu Panel Desktop (Portal) */}
                      {openActionMenuId === user.id && menuAnchorRect && ReactDOM.createPortal(
                        <div
                          className={`fixed w-52 rounded-2xl shadow-2xl p-2 z-[999999] border backdrop-blur-xl animate-fade-in flex flex-col gap-2 portal-dropdown-menu
                            ${classes.bgPrimary} ${classes.borderPrimary}`}
                          style={{
                            top: (menuAnchorRect.top + menuAnchorRect.height + 170) > window.innerHeight
                              ? `${menuAnchorRect.top - 165}px` // Abrir hacia arriba si no hay espacio
                              : `${menuAnchorRect.top + menuAnchorRect.height + 8}px`, // Abrir hacia abajo normalmente
                            left: `${menuAnchorRect.left + menuAnchorRect.width - 208}px`
                          }}
                        >
                          {canEditUsers && (
                            <button
                              onClick={() => {
                                handleEditUser(user);
                                setOpenActionMenuId(null);
                                setMenuAnchorRect(null);
                              }}
                              className="w-full text-left px-4 py-2 text-sm flex items-center space-x-3 transition-colors text-white bg-blue-500 hover:bg-blue-600 rounded-xl"
                            >
                              <span className="text-base flex-shrink-0">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                              </span>
                              <span className="font-medium">Editar</span>
                            </button>
                          )}

                          {canEditUsers && user.id !== currentUser?.id && (
                            <button
                              onClick={() => {
                                handleToggleStatus(user.id);
                                setOpenActionMenuId(null);
                                setMenuAnchorRect(null);
                              }}
                              className={`w-full text-left px-4 py-2 text-sm flex items-center space-x-3 transition-colors text-white rounded-xl
                                ${user.isActive ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-green-500 hover:bg-green-600'}`}
                            >
                              <span className="text-base flex-shrink-0">
                                {user.isActive ? (
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                ) : (
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                )}
                              </span>
                              <span className="font-medium">{user.isActive ? 'Desactivar' : 'Activar'}</span>
                            </button>
                          )}

                          {canEditUsers && (
                            <button
                              onClick={() => {
                                setShowPasswordModal(user);
                                setOpenActionMenuId(null);
                                setMenuAnchorRect(null);
                              }}
                              className="w-full text-left px-4 py-2 text-sm flex items-center space-x-3 transition-colors text-white bg-purple-500 hover:bg-purple-600 rounded-xl mt-1"
                            >
                              <span className="text-base flex-shrink-0">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
                              </span>
                              <span className="font-medium">Reset Password</span>
                            </button>
                          )}

                          {canDeleteUsers && user.id !== currentUser?.id && (
                            <button
                              onClick={() => {
                                setShowDeleteConfirm(user.id);
                                setOpenActionMenuId(null);
                                setMenuAnchorRect(null);
                              }}
                              className="w-full text-left px-4 py-2 text-sm flex items-center space-x-3 transition-colors text-white bg-red-500 hover:bg-red-600 rounded-xl mt-1"
                            >
                              <span className="text-base flex-shrink-0">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                              </span>
                              <span className="font-medium">Eliminar</span>
                            </button>
                          )}
                        </div>,
                        document.body
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Vista Mobile (Cards de diseño premium) */}
        <div className="block lg:hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
            {filteredUsers.map((user) => (
              <div
                key={user.id}
                className={`group backdrop-blur-3xl rounded-2xl border transition-all duration-500 relative overflow-hidden flex flex-col ${isDarkMode
                  ? 'bg-white/[0.02] border-white/5 shadow-2xl hover:bg-white/[0.05] hover:border-white/10'
                  : 'bg-white/40 border-slate-200 shadow-xl hover:bg-white/60 hover:border-slate-300'}`}
              >
                {/* Shine Animation */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/5 to-transparent animate-shine"></div>
                </div>

                <div className="p-4 relative z-10 flex flex-col h-full">
                  {/* Header: Img + Text en la misma línea */}
                  <div className="flex items-start space-x-3 mb-4">
                    <div className={`shrink-0 flex items-center justify-center w-11 h-11 rounded-xl ${isDarkMode ? 'bg-slate-800' : 'bg-slate-200'} text-slate-400 border border-white/10 shadow-inner overflow-hidden group-hover:scale-105 transition-transform duration-500`}>
                      {user.avatar ? (
                        <span className="text-xl leading-none">{user.avatar}</span>
                      ) : (
                        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className={`font-bold ${classes.textPrimary} text-base leading-tight truncate`}>
                          {user.firstName} {user.lastName}
                        </div>
                        <div className="shrink-0 scale-90 origin-right">
                          {getStatusBadge(user.isActive)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                        <span className={`text-[10px] font-mono font-black ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>@{user.username}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-500/40"></span>
                        <div className="scale-[0.8] origin-left">
                          {getRoleBadge(user.role)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Info Grid: Depto + Contacto mas compacto */}
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <div className="p-2 rounded-xl border border-white/5 bg-black/5 backdrop-blur-sm">
                      <span className="text-[8px] font-bold opacity-30 uppercase tracking-wider block mb-0.5">Departamento</span>
                      <span className={`text-[10px] font-bold ${classes.textTertiary} truncate block`}>{user.department || 'General'}</span>
                    </div>
                    <div className="p-2 rounded-xl border border-white/5 bg-black/5 backdrop-blur-sm">
                      <span className="text-[8px] font-bold opacity-30 uppercase tracking-wider block mb-0.5">Email</span>
                      <span className={`text-[10px] font-medium ${classes.textSecondary} truncate block`}>{user.email}</span>
                    </div>
                  </div>

                  <div className="mt-auto flex justify-end pt-2 border-t border-white/5 relative action-menu-container">
                    <button
                      onClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const menuId = user.id + '_mobile';
                        if (openActionMenuId === menuId) {
                          setOpenActionMenuId(null);
                          setMenuAnchorRect(null);
                        } else {
                          setOpenActionMenuId(menuId);
                          setMenuAnchorRect({
                            top: rect.top,
                            left: rect.left,
                            width: rect.width,
                            height: rect.height
                          });
                        }
                      }}
                      className={`p-1.5 rounded-lg transition-all duration-200 border border-transparent 
                      ${openActionMenuId === user.id + '_mobile' ? `bg-blue-500/10 border-blue-500/20 text-blue-400` : `hover:${classes.bgTertiary} ${classes.textSecondary} hover:text-white`}`}
                      title="Opciones"
                    >
                      <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                        <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                      </svg>
                    </button>

                    {/* Dropdown Menu Panel Mobile (Portal) */}
                    {openActionMenuId === user.id + '_mobile' && menuAnchorRect && ReactDOM.createPortal(
                      <div
                        className={`fixed w-60 rounded-2xl shadow-2xl p-3 z-[999999] border backdrop-blur-xl animate-fade-in flex flex-col gap-2 portal-dropdown-menu
                        ${classes.bgPrimary} ${classes.borderPrimary}`}
                        style={{
                          top: (menuAnchorRect.top + menuAnchorRect.height + 240) > window.innerHeight
                            ? `${menuAnchorRect.top - 230}px` // Abrir hacia arriba
                            : `${menuAnchorRect.top + menuAnchorRect.height + 8}px`, // Abrir hacia abajo
                          left: `${menuAnchorRect.left + menuAnchorRect.width - 240}px`
                        }}
                      >
                        {canEditUsers && (
                          <button
                            onClick={() => {
                              handleEditUser(user);
                              setOpenActionMenuId(null);
                              setMenuAnchorRect(null);
                            }}
                            className="w-full text-left px-4 py-3 text-base flex items-center space-x-3 transition-colors text-white bg-blue-500 hover:bg-blue-600 rounded-xl"
                          >
                            <span className="text-lg flex-shrink-0">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                            </span>
                            <span className="font-medium">Editar</span>
                          </button>
                        )}

                        {canEditUsers && user.id !== currentUser?.id && (
                          <button
                            onClick={() => {
                              handleToggleStatus(user.id);
                              setOpenActionMenuId(null);
                              setMenuAnchorRect(null);
                            }}
                            className={`w-full text-left px-4 py-3 text-base flex items-center space-x-3 transition-colors text-white rounded-xl
                            ${user.isActive ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-green-500 hover:bg-green-600'}`}
                          >
                            <span className="text-lg flex-shrink-0">
                              {user.isActive ? (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                              ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                              )}
                            </span>
                            <span className="font-medium">{user.isActive ? 'Desactivar' : 'Activar'}</span>
                          </button>
                        )}

                        {canDeleteUsers && user.id !== currentUser?.id && (
                          <button
                            onClick={() => {
                              setShowDeleteConfirm(user.id);
                              setOpenActionMenuId(null);
                              setMenuAnchorRect(null);
                            }}
                            className="w-full text-left px-4 py-3 text-base flex items-center space-x-3 transition-colors text-white bg-red-500 hover:bg-red-600 rounded-xl mt-1"
                          >
                            <span className="text-lg flex-shrink-0">
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            </span>
                            <span className="font-medium">Eliminar</span>
                          </button>
                        )}
                      </div>,
                      document.body
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {filteredUsers.length === 0 && (
          <div className={`text-center py-16 border-t ${classes.borderPrimary} flex flex-col items-center justify-center`}>
            <div className={`w-20 h-20 mb-6 rounded-full flex items-center justify-center bg-slate-800/50 border border-slate-700/50`}>
              <svg className="w-10 h-10 text-slate-500" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
            </div>
            <p className={`text-xl font-medium ${classes.textPrimary} mb-2`}>No se encontraron usuarios</p>
            <p className={classes.textSecondary}>Intenta cambiar los filtros de búsqueda</p>
          </div>
        )}
      </div>

      {/* Modal de usuario */}
      {showUserModal && ReactDOM.createPortal(
        <div className="fixed inset-0 z-[1050] flex items-center justify-center transition-opacity duration-300 pointer-events-none p-0 md:p-6" style={{ top: 0, left: 0, right: 0, bottom: 0 }}>
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/65 backdrop-blur-md pointer-events-auto"
            style={{ top: 0, bottom: 0, left: 0, right: 0 }}
            onClick={() => setShowUserModal(false)}
          />
          <div className={`relative w-full md:max-w-2xl h-full md:h-auto md:max-h-[90vh] md:rounded-[2.5rem] border shadow-2xl animate-slide-left md:animate-zoom-in z-10 flex flex-col backdrop-blur-3xl pointer-events-auto ${isDarkMode ? 'bg-slate-900/75 border-white/5' : 'bg-white/90 border-slate-200/50'}`}>
            <div className={`flex-shrink-0 flex items-center justify-between p-6 border-b backdrop-blur-3xl ${isDarkMode ? 'bg-slate-900/50 border-white/5' : 'bg-white/70 border-slate-200/50'} md:rounded-t-[2.5rem]`}>
              <h2 className={`text-2xl font-bold ${classes.textPrimary}`}>
                {selectedUser ? 'Editar Usuario' : 'Nuevo Usuario'}
              </h2>
              <button
                onClick={() => setShowUserModal(false)}
                className={`text-2xl ${classes.textSecondary} hover:${classes.textPrimary} transition-colors p-2 rounded-full hover:${classes.bgTertiary}`}
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            {/* Scrollable body */}
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              <div className="p-6">
                <form id="user-form" onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-6 flex-1">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
                          Nombre *
                        </label>
                        <input
                          type="text"
                          value={formData.firstName}
                          onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                          className={`w-full px-4 py-2 rounded-xl backdrop-blur-md ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} ${formErrors.firstName ? 'border-red-500' : ''} focus:outline-none focus:ring-2 focus:ring-blue-500`}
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
                          className={`w-full px-4 py-2 rounded-xl backdrop-blur-md ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} ${formErrors.lastName ? 'border-red-500' : ''} focus:outline-none focus:ring-2 focus:ring-blue-500`}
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
                          className={`w-full px-4 py-2 rounded-xl backdrop-blur-md ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} ${formErrors.username ? 'border-red-500' : ''} focus:outline-none focus:ring-2 focus:ring-blue-500`}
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
                          className={`w-full px-4 py-2 rounded-xl backdrop-blur-md ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} ${formErrors.email ? 'border-red-500' : ''} focus:outline-none focus:ring-2 focus:ring-blue-500`}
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
                          className={`w-full px-4 py-2 rounded-xl backdrop-blur-md ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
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
                          className={`w-full px-4 py-2 rounded-xl backdrop-blur-md ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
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
                          className={`w-full px-4 py-2 rounded-xl backdrop-blur-md ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-white/60 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500`}
                        >
                          {ROLES.map(role => (
                            <option key={role.id} value={role.id}>
                              {role.icon} {role.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex items-center pt-8">
                        <label className="flex items-center cursor-pointer space-x-3">
                          <input
                            type="checkbox"
                            checked={formData.isActive}
                            onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                            className={`w-5 h-5 rounded border-gray-300 text-blue-500 focus:ring-blue-500`}
                          />
                          <span className={`text-sm font-medium ${classes.textPrimary}`}>
                            Usuario activo
                          </span>
                        </label>
                      </div>
                    </div>

                    <div className={`p-4 rounded-2xl ${isDarkMode ? 'bg-white/5' : 'bg-slate-50'} border ${classes.borderPrimary}`}>
                      <h3 className={`text-sm font-semibold ${classes.textPrimary} mb-3 uppercase tracking-wider`}>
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

                  </div>
                </form>
              </div>
            </div>

            {/* Sticky Footer — siempre visible */}
            <div className={`flex-shrink-0 flex items-center justify-end space-x-4 px-6 py-4 border-t backdrop-blur-3xl ${isDarkMode ? 'bg-slate-900/50 border-white/5' : 'bg-white/70 border-slate-200/50'} md:rounded-b-[2.5rem]`}>
              <button
                type="button"
                onClick={() => setShowUserModal(false)}
                className={`px-6 py-3 rounded-xl backdrop-blur-md transition-all duration-300 ${isDarkMode ? 'bg-white/5 border border-white/10 hover:bg-white/10' : 'bg-slate-100 border border-slate-200 hover:bg-slate-200'} ${classes.textPrimary}`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="user-form"
                disabled={isLoading}
                className="px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl hover:scale-105 shadow-lg shadow-blue-500/20 transition-all duration-300 disabled:opacity-50 font-medium"
              >
                {isLoading ? 'Guardando...' : (selectedUser ? 'Actualizar Usuario' : 'Crear Usuario')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal de confirmación de eliminación */}
      {showDeleteConfirm && ReactDOM.createPortal(
        <div className="fixed inset-0 z-[1060] flex items-center justify-center p-4" style={{ top: 0 }}>
          <div className={`backdrop-blur-3xl rounded-3xl p-8 w-full max-w-md shadow-2xl border animate-fade-in ${isDarkMode ? 'bg-slate-900/60 border-white/10' : 'bg-white/80 border-slate-200/50'}`}>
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
                  className={`px-6 py-2 rounded-xl backdrop-blur-md transition-all duration-300 ${isDarkMode ? 'bg-white/5 border border-white/10 hover:bg-white/10' : 'bg-slate-100 hover:bg-slate-200'} ${classes.textPrimary}`}
                >
                  Cancelar
                </button>
                <button
                  onClick={() => handleDeleteUser(showDeleteConfirm)}
                  disabled={isLoading}
                  className="px-6 py-2 bg-gradient-to-r from-red-500 to-rose-600 text-white rounded-xl hover:scale-105 shadow-lg shadow-red-500/20 transition-all duration-300 disabled:opacity-50"
                >
                  {isLoading ? 'Eliminando...' : 'Eliminar'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal de Reset Password */}
      {showPasswordModal && ReactDOM.createPortal(
        <div className="fixed inset-0 z-[1060] flex items-center justify-center p-4" style={{ top: 0 }}>
          <div 
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => {
              setShowPasswordModal(null);
              setNewPassword('');
            }}
          ></div>
          <div className={`relative backdrop-blur-3xl rounded-3xl p-8 w-full max-w-md shadow-2xl border animate-modal-enter ${isDarkMode ? 'bg-slate-900/90 border-white/10 text-white' : 'bg-white/90 border-slate-200 text-slate-900'}`}>
            <div className="flex items-center space-x-3 mb-6">
              <div className="p-3 rounded-2xl bg-purple-500/20 text-purple-500">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
              </div>
              <div>
                <h2 className="text-xl font-bold">Resetear Contraseña</h2>
                <p className="text-sm opacity-60">Para @{showPasswordModal.username}</p>
              </div>
            </div>

            <div className="space-y-4 mb-8">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider opacity-50 mb-2 ml-1">Nueva Contraseña</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoFocus
                  placeholder="Mínimo 6 caracteres"
                  className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}
                />
              </div>
            </div>

            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowPasswordModal(null);
                  setNewPassword('');
                }}
                className={`flex-1 px-6 py-3 rounded-xl font-semibold transition-all ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/10' : 'bg-slate-100 hover:bg-slate-200 border-slate-200'}`}
              >
                Cancelar
              </button>
              <button
                onClick={handleResetPassword}
                disabled={!newPassword.trim() || newPassword.length < 6 || isLoading}
                className={`flex-1 px-6 py-3 rounded-xl font-semibold bg-gradient-to-r from-purple-500 to-blue-600 text-white shadow-lg shadow-purple-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 disabled:scale-100 flex items-center justify-center`}
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  'Confirmar Reset'
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default UserManagement;
