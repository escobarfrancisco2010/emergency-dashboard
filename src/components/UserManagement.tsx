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
    appUsers,
    currentUser,
    createUser,
    updateUser,
    deleteUser,
    toggleUserStatus,
    fetchAppUsers,
    updateAppUser,
    deleteAppUser,
    toggleAppUserStatus,
    changePassword,
    resetUserPassword,
    hasPermission,
    isLoading
  } = useUser();

  const [activeTab, setActiveTab] = useState<'admins' | 'app'>('admins');

  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [deleteWarning, setDeleteWarning] = useState<{ userId: string; count: number } | null>(null);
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

  useEffect(() => {
    if (activeTab === 'app' && appUsers.length === 0) {
      fetchAppUsers();
    }
  }, [activeTab, appUsers.length, fetchAppUsers]);

  // Verificar permisos
  const canCreateUsers = hasPermission('users.create');
  const canEditUsers = hasPermission('users.edit');
  const canDeleteUsers = hasPermission('users.delete');

  // Filtrar usuarios según pestaña activa
  const currentUsersList = activeTab === 'admins' ? users : appUsers;

  const filteredUsers = currentUsersList.filter(user => {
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
        // Actualizar usuario existente según el tipo
        if (activeTab === 'admins') {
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
          await updateAppUser(selectedUser.id, {
            email: formData.email,
            firstName: formData.firstName,
            lastName: formData.lastName,
            phone: formData.phone || undefined,
            department: formData.department || undefined,
            isActive: formData.isActive
          });
        }
      } else {
        // Crear nuevo usuario (solo disponible para admins en este panel por ahora)
        if (activeTab === 'admins') {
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
        } else {
          console.warn('Creación de usuarios de la App no disponible desde este panel');
        }
      }

      setShowUserModal(false);
    } catch (error) {
      console.error('Error al guardar usuario:', error);
    }
  };

  const handleDeleteUser = async (userId: string, force: boolean = false) => {
    try {
      if (activeTab === 'admins') {
        await deleteUser(userId);
        setShowDeleteConfirm(null);
        setDeleteWarning(null);
      } else {
        const result = await deleteAppUser(userId, force);
        if (result?.code === 'HAS_EMERGENCIES') {
          setDeleteWarning({ userId, count: result.count || 0 });
          return;
        }
        setShowDeleteConfirm(null);
        setDeleteWarning(null);
      }
    } catch (error) {
      console.error('Error al eliminar usuario:', error);
    }
  };

  const handleToggleStatus = async (userId: string) => {
    try {
      if (activeTab === 'admins') {
        await toggleUserStatus(userId);
      } else {
        await toggleAppUserStatus(userId);
      }
    } catch (error) {
      console.error('Error al cambiar estado:', error);
    }
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <span className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-lg border transition-all duration-300 ${isDarkMode ? 'bg-emerald-500/5 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50/50 text-emerald-600 border-emerald-200'}`}>
        Activo
      </span>
    ) : (
      <span className={`px-2.5 py-1 text-[10px] font-bold uppercase rounded-lg border transition-all duration-300 ${isDarkMode ? 'bg-slate-500/5 text-slate-400 border-slate-500/20' : 'bg-slate-50/50 text-slate-500 border-slate-200'}`}>
        Inactivo
      </span>
    );
  };

  const getRoleBadge = (role: UserRole) => {
    const roleInfo = getRoleById(role);
    if (!roleInfo) return null;

    return (
      <span className={`px-2 py-0.5 text-[9px] uppercase tracking-wider font-extrabold rounded-md border ${isDarkMode ? 'bg-white/5 border-white/10 text-white/80' : 'bg-slate-100/50 border-slate-200 text-slate-600'}`}>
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
          <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${classes.textPrimary} mb-1.5`}>
            Usuarios del Sistema
          </h1>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full bg-blue-500/40 animate-pulse`}></span>
            <p className={`text-[11px] sm:text-xs font-medium uppercase tracking-[0.2em] ${classes.textSecondary} opacity-70`}>
              Panel de Control de Accesos
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-4 w-full sm:w-auto">
          {onBack && (
            <button
              onClick={onBack}
              className={`flex-1 sm:flex-none px-5 py-3 rounded-2xl backdrop-blur-md transition-all duration-300 border ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50'} ${classes.textPrimary} flex items-center justify-center space-x-3 text-sm font-bold tracking-wide group shadow-sm hover:shadow-md`}
            >
              <svg className="w-4 h-4 transition-transform group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" /></svg>
              <span>Volver</span>
            </button>
          )}

          {canCreateUsers && (
            <button
              onClick={handleCreateUser}
              className="flex-1 sm:flex-none px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center space-x-3 text-sm font-black tracking-wide shadow-xl shadow-slate-900/10 dark:shadow-white/5"
            >
              <svg className="w-5 h-5 font-bold" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" /></svg>
              <span>NUEVO USUARIO</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 p-1 rounded-2xl bg-slate-900/10 dark:bg-white/5 border border-slate-200 dark:border-white/10 w-fit">
        <button
          onClick={() => setActiveTab('admins')}
          className={`px-6 py-2.5 rounded-xl text-xs font-black tracking-widest transition-all duration-300 ${activeTab === 'admins' 
            ? 'bg-white dark:bg-white text-slate-900 shadow-xl' 
            : 'text-slate-500 hover:text-slate-700 dark:hover:text-white'}`}
        >
          USUARIOS DASHBOARD
        </button>
        <button
          onClick={() => setActiveTab('app')}
          className={`px-6 py-2.5 rounded-xl text-xs font-black tracking-widest transition-all duration-300 ${activeTab === 'app' 
            ? 'bg-white dark:bg-white text-slate-900 shadow-xl' 
            : 'text-slate-500 hover:text-slate-700 dark:hover:text-white'}`}
        >
          USUARIOS APP
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-8">
        {[
          { label: activeTab === 'admins' ? 'Usuarios Dashboard' : 'Usuarios App', value: currentUsersList.length, color: 'blue' },
          { label: 'Activos', value: currentUsersList.filter(u => u.isActive).length, color: 'green' },
          { label: activeTab === 'admins' ? 'Staff' : 'App Users', value: activeTab === 'admins' ? users.length : appUsers.length, color: 'red' },
          {
            label: 'Hoy', value: currentUsersList.filter(u => {
              if (!u.lastLogin) return false;
              const lastLogin = new Date(u.lastLogin);
              const today = new Date();
              return lastLogin.toDateString() === today.toDateString();
            }).length, color: 'blue'
          }
        ].map((stat, i) => (
          <div key={i} className={`backdrop-blur-3xl rounded-3xl p-5 border shadow-sm transition-all duration-500 hover:shadow-xl hover:translate-y-[-2px] ${isDarkMode
            ? 'bg-white/[0.02] border-white/10 shadow-black/20'
            : 'bg-white border-slate-200 shadow-slate-200/40'
            }`}>
            <p className={`text-[10px] uppercase font-black tracking-widest ${classes.textSecondary} mb-2 opacity-50`}>{stat.label}</p>
            <p className={`text-3xl font-black ${classes.textPrimary} tracking-tighter`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filtros */}
      <div className={`backdrop-blur-3xl rounded-[2rem] p-6 border shadow-sm ${isDarkMode
        ? 'bg-white/[0.02] border-white/10 shadow-black/20'
        : 'bg-white border-slate-200 shadow-slate-200/40'
        }`}>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="space-y-2">
            <label className={`block text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} opacity-40 px-1`}>
              Búsqueda
            </label>
            <div className="relative group">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Nombre, usuario..."
                className={`w-full px-4 py-3 rounded-2xl backdrop-blur-md transition-all ${isDarkMode ? 'bg-white/5 border-white/10 focus:bg-white/10' : 'bg-slate-50 border-slate-200 focus:bg-white'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs font-medium`}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className={`block text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} opacity-40 px-1`}>
              Rol de Acceso
            </label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as UserRole | 'all')}
              className={`w-full px-4 py-3 rounded-2xl backdrop-blur-md transition-all ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'} ${classes.textPrimary} focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs font-medium appearance-none cursor-pointer`}
            >
              <option value="all">Todos los roles</option>
              {ROLES.map(role => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className={`block text-[10px] font-black uppercase tracking-[0.2em] ${classes.textSecondary} opacity-40 px-1`}>
              Estado de Cuenta
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
              className={`w-full px-4 py-3 rounded-2xl backdrop-blur-md transition-all border ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'} focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-xs font-medium appearance-none cursor-pointer`}
            >
              <option value="all">Todos los estados</option>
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
              className={`w-full px-4 py-3 rounded-2xl backdrop-blur-md transition-all duration-300 font-black text-[10px] uppercase tracking-[0.15em] ${isDarkMode ? 'bg-white/5 border border-white/10 hover:bg-white/10 text-blue-400' : 'bg-slate-50 border border-slate-200 hover:bg-slate-100 text-blue-600'} active:scale-95`}
            >
              Reiniciar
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
          <table className="w-full border-collapse table-fixed">
            <thead className={`${isDarkMode ? 'bg-white/[0.02]' : 'bg-slate-50/50'}`}>
              <tr>
                <th className={`w-[30%] text-left py-3 px-4 ${classes.textPrimary} font-bold text-[10px] uppercase tracking-wider`}>Usuario</th>
                {activeTab === 'admins' ? (
                  <th className={`w-[15%] text-left py-3 px-2 ${classes.textPrimary} font-bold text-[10px] uppercase tracking-wider`}>Rol</th>
                ) : (
                  <th className={`w-[15%] text-left py-3 px-2 ${classes.textPrimary} font-bold text-[10px] uppercase tracking-wider`}>DNI</th>
                )}
                <th className={`w-[15%] text-left py-3 px-2 ${classes.textPrimary} font-bold text-[10px] uppercase tracking-wider`}>Estado</th>
                <th className={`w-[20%] text-left py-3 px-2 ${classes.textPrimary} font-bold text-[10px] uppercase tracking-wider`}>
                  {activeTab === 'admins' ? 'Depto' : 'Registrado'}
                </th>
                <th className={`w-[10%] text-right py-3 px-4 ${classes.textPrimary} font-bold text-[10px] uppercase tracking-wider`}>Acciones</th>
              </tr>
            </thead>
            <tbody className={`divide-y ${isDarkMode ? 'divide-white/10' : 'divide-slate-100'}`}>
              {filteredUsers.map((user, index) => (
                <tr
                  key={user.id}
                  className={`border-t transition-colors ${isDarkMode ? 'border-white/5 hover:bg-white/[0.02]' : 'border-slate-50 hover:bg-slate-50/50'}`}
                >
                  <td className="py-5 px-4 overflow-hidden">
                    <div className="flex items-center space-x-3 overflow-hidden">
                      <div className={`shrink-0 flex items-center justify-center w-8 h-8 rounded-full text-[10px] font-black border ${isDarkMode ? 'bg-white/5 border-white/10 text-white/50' : 'bg-slate-50 border-slate-200 text-slate-400 shadow-inner'}`}>
                        {(user.firstName || '').charAt(0)}{(user.lastName || '').charAt(0) || (user.username || '').charAt(0).toUpperCase() || '?'}
                      </div>
                      <div className="overflow-hidden min-w-0 flex-1">
                        <div 
                          className={`font-black ${classes.textPrimary} text-[12px] leading-tight tracking-tight truncate`}
                          title={`${user.firstName} ${user.lastName}`}
                        >
                          {user.firstName} {user.lastName}
                        </div>
                        <div className="mt-0.5 space-y-0 overflow-hidden">
                          <div 
                            className={`text-[9.5px] font-semibold ${classes.textSecondary} opacity-60 tracking-wide truncate`}
                            title={user.email}
                          >
                            {user.email}
                          </div>
                          {user.username && (
                            <div className={`text-[9.5px] font-bold ${isDarkMode ? 'text-blue-400/80' : 'text-blue-600/80'} truncate`}>
                              @{user.username}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-2 overflow-hidden">
                    <div className="truncate">
                      {activeTab === 'admins' ? getRoleBadge(user.role) : (
                        <span className={`text-[11px] font-bold ${isDarkMode ? 'text-slate-400' : 'text-slate-600'}`}>
                          {user.dni || 'N/A'}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-2 overflow-hidden">
                    <div className="truncate">
                      {getStatusBadge(user.isActive)}
                    </div>
                  </td>
                  <td className="py-4 px-2 overflow-hidden">
                    <span className={`text-[11px] ${classes.textSecondary} truncate block w-full`} title={activeTab === 'admins' ? (user.department || '') : (user.createdAt || '')}>
                      {activeTab === 'admins' ? (user.department || '-') : (user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '-')}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right">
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
                  <div className="flex items-start space-x-4 mb-5">
                    <div className={`shrink-0 flex items-center justify-center w-12 h-12 rounded-full ${isDarkMode ? 'bg-white/5' : 'bg-slate-50'} text-[13px] font-black text-slate-400 border border-white/10 shadow-inner group-hover:scale-105 transition-transform duration-500`}>
                      {(user.firstName || '').charAt(0)}{(user.lastName || '').charAt(0) || (user.username || '').charAt(0).toUpperCase() || '?'}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className={`font-black ${classes.textPrimary} text-lg leading-tight truncate tracking-tight`}>
                          {user.firstName} {user.lastName}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <div className="scale-90 origin-left">
                          {getRoleBadge(user.role)}
                        </div>
                        <span className="w-1 h-1 rounded-full bg-slate-500/20"></span>
                        <span className={`text-[11px] font-bold ${isDarkMode ? 'text-blue-400/60' : 'text-blue-600/60'}`}>@{user.username}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 mb-5">
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/5">
                      <span className="text-[10px] font-black opacity-30 uppercase tracking-widest">
                        {activeTab === 'admins' ? 'Departamento' : 'DNI'}
                      </span>
                      <span className={`text-[11px] font-bold ${classes.textPrimary}`}>
                        {activeTab === 'admins' ? (user.department || 'General') : (user.dni || 'N/A')}
                      </span>
                    </div>
                    {activeTab === 'app' && user.createdAt && (
                      <div className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/5">
                        <span className="text-[10px] font-black opacity-30 uppercase tracking-widest">Registrado</span>
                        <span className={`text-[11px] font-bold ${classes.textPrimary}`}>
                          {new Date(user.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between p-3 rounded-2xl bg-white/5 border border-white/5">
                      <span className="text-[10px] font-black opacity-30 uppercase tracking-widest">Estado</span>
                      {getStatusBadge(user.isActive)}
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
                              console.log(`[FE] Mobile Modal Delete Click for ${user.id}`);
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

      {showUserModal && ReactDOM.createPortal(
        <div className="fixed inset-0 z-[1050] flex justify-end transition-opacity duration-300 pointer-events-none" style={{ top: 0, left: 0, right: 0, bottom: 0 }}>
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm pointer-events-auto"
            style={{ top: 0, bottom: 0, left: 0, right: 0 }}
            onClick={() => setShowUserModal(false)}
          />
          <div className={`relative w-full md:w-[450px] h-full shadow-2xl animate-slide-left z-10 flex flex-col backdrop-blur-3xl pointer-events-auto border-l ${isDarkMode ? 'bg-slate-900/95 border-white/5' : 'bg-white/95 border-slate-200/50'}`}>
            <div className={`flex-shrink-0 flex items-center justify-between p-8 border-b backdrop-blur-3xl ${isDarkMode ? 'bg-slate-900/50 border-white/5' : 'bg-white/70 border-slate-200/50'}`}>
              <div>
                <h2 className={`text-2xl font-black tracking-tight ${classes.textPrimary}`}>
                  {selectedUser ? 'Editar Perfil' : 'Registro de Usuario'}
                </h2>
                <p className={`text-[10px] font-bold uppercase tracking-widest ${classes.textSecondary} opacity-40 mt-1`}>
                  {selectedUser ? 'Modificar credenciales de acceso' : 'Alta de nuevo personal en el sistema'}
                </p>
              </div>
              <button
                onClick={() => setShowUserModal(false)}
                className={`text-xl ${classes.textSecondary} hover:${classes.textPrimary} transition-all p-3 rounded-2xl hover:${classes.bgTertiary} border border-transparent hover:border-white/10`}
                aria-label="Cerrar"
              >
                <svg className="w-5 h-5 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" /></svg>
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
                              {role.name}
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

                    <div className={`p-5 rounded-3xl ${isDarkMode ? 'bg-white/[0.03]' : 'bg-slate-50/50'} border ${classes.borderPrimary}`}>
                      <h3 className={`text-[10px] font-black ${classes.textPrimary} mb-4 uppercase tracking-[0.2em] opacity-40`}>
                        Privilegios asignados
                      </h3>
                      <div className="grid grid-cols-1 gap-3">
                        {getUserPermissions(formData.role).map(permission => (
                          <div key={permission.id} className="flex items-center space-x-3 group">
                            <span className="w-5 h-5 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-500 shrink-0 border border-emerald-500/20">
                              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                            </span>
                            <span className={`text-[12px] font-semibold ${classes.textSecondary} group-hover:${classes.textPrimary} transition-colors`}>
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
            <div className={`flex-shrink-0 flex items-center justify-end space-x-4 px-8 py-6 border-t backdrop-blur-3xl ${isDarkMode ? 'bg-slate-900/50 border-white/5' : 'bg-white/70 border-slate-200/50'}`}>
              <button
                type="button"
                onClick={() => setShowUserModal(false)}
                className={`flex-1 md:flex-none px-6 py-3.5 rounded-2xl backdrop-blur-md transition-all duration-300 font-black uppercase tracking-widest text-[10px] ${isDarkMode ? 'bg-white/5 border border-white/10 hover:bg-white/10' : 'bg-slate-100 border border-slate-200 hover:bg-slate-200'} ${classes.textPrimary} opacity-60 hover:opacity-100`}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="user-form"
                disabled={isLoading}
                className="flex-[1.5] md:flex-none px-10 py-3.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-black/10 dark:shadow-white/5 transition-all duration-300 disabled:opacity-50 font-black uppercase tracking-widest text-[10px]"
              >
                {isLoading ? 'Procesando...' : (selectedUser ? 'Aplicar Cambios' : 'Confirmar Registro')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Modal de confirmación de eliminación */}
      {showDeleteConfirm && ReactDOM.createPortal(
        <div className="fixed inset-0 z-[1060] flex items-center justify-center p-4" style={{ top: 0 }}>
          <div className={`backdrop-blur-2xl rounded-3xl p-8 border max-w-sm w-full mx-4 shadow-2xl ${isDarkMode ? 'bg-slate-900/90 border-white/10' : 'bg-white border-slate-200'}`}>
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mb-6 mx-auto">
              <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <h3 className={`text-xl font-black ${classes.textPrimary} text-center mb-2 tracking-tight uppercase`}>
              {deleteWarning ? '¡ADVERTENCIA DE SEGURIDAD!' : '¿ELIMINAR USUARIO?'}
            </h3>
            <p className={`text-sm ${classes.textSecondary} text-center mb-8 font-medium leading-relaxed`}>
              {deleteWarning 
                ? `Este usuario tiene ${deleteWarning.count} emergencias registradas en el historial. Eliminar este usuario podría afectar la integridad de los reportes históricos.` 
                : 'Esta acción no se puede deshacer. El usuario perderá el acceso al sistema de forma permanente.'}
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => {
                  setShowDeleteConfirm(null);
                  setDeleteWarning(null);
                }}
                className={`flex-1 px-6 py-4 rounded-2xl font-black text-xs tracking-widest transition-all ${isDarkMode ? 'bg-white/5 text-white hover:bg-white/10' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                CANCELAR
              </button>
              <button
                onClick={() => handleDeleteUser(showDeleteConfirm!, !!deleteWarning)}
                className="flex-1 px-6 py-4 bg-red-500 text-white rounded-2xl font-black text-xs tracking-widest shadow-xl shadow-red-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
              >
                {deleteWarning ? 'CONFIRMAR BORRADO' : 'ELIMINAR AHORA'}
              </button>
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
