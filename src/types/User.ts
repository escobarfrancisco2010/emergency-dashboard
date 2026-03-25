export type UserRole = 'admin' | 'supervisor' | 'operator' | 'viewer';

export interface Permission {
  id: string;
  name: string;
  description: string;
  category: string;
}

export interface Role {
  id: UserRole;
  name: string;
  description: string;
  permissions: string[];
  color: string;
  icon: string;
}

export interface User {
  id: string;
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  role: UserRole;
  avatar?: string;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
  phone?: string;
  department?: string;
  dni?: string;
}

export interface UserSession {
  id: string;
  userId: string;
  username: string;
  role: UserRole;
  permissions: string[];
  loginTime: string;
  lastActivity: string;
  ipAddress?: string;
  userAgent?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  action: string;
  resource: string;
  details: string;
  timestamp: string;
  ipAddress?: string;
  success: boolean;
}

// Definición de permisos disponibles
export const PERMISSIONS: Permission[] = [
  // Emergencias
  { id: 'emergency.view', name: 'Ver Emergencias', description: 'Ver lista de emergencias', category: 'Emergencias' },
  { id: 'emergency.resolve', name: 'Resolver Emergencias', description: 'Marcar emergencias como resueltas', category: 'Emergencias' },
  { id: 'emergency.cancel', name: 'Cancelar Emergencias', description: 'Cancelar emergencias activas', category: 'Emergencias' },
  { id: 'emergency.assign', name: 'Asignar Emergencias', description: 'Asignar emergencias a operadores', category: 'Emergencias' },
  { id: 'emergency.attend', name: 'Atender Emergencias', description: 'Marcar emergencias como en atención', category: 'Emergencias' },
  
  // Dashboard
  { id: 'dashboard.view', name: 'Ver Dashboard', description: 'Acceso al dashboard principal', category: 'Dashboard' },
  { id: 'dashboard.analytics', name: 'Ver Analíticas', description: 'Acceso a gráficos y métricas', category: 'Dashboard' },
  { id: 'dashboard.map', name: 'Ver Mapa', description: 'Acceso al mapa en tiempo real', category: 'Dashboard' },
  
  // Usuarios
  { id: 'users.view', name: 'Ver Usuarios', description: 'Ver lista de usuarios del sistema', category: 'Usuarios' },
  { id: 'users.create', name: 'Crear Usuarios', description: 'Crear nuevos usuarios', category: 'Usuarios' },
  { id: 'users.edit', name: 'Editar Usuarios', description: 'Modificar información de usuarios', category: 'Usuarios' },
  { id: 'users.delete', name: 'Eliminar Usuarios', description: 'Eliminar usuarios del sistema', category: 'Usuarios' },
  { id: 'users.roles', name: 'Gestionar Roles', description: 'Asignar y modificar roles de usuarios', category: 'Usuarios' },
  
  // Sistema
  { id: 'system.settings', name: 'Configuración', description: 'Acceso a configuración del sistema', category: 'Sistema' },
  { id: 'system.audit', name: 'Logs de Auditoría', description: 'Ver logs de actividad del sistema', category: 'Sistema' },
  { id: 'system.backup', name: 'Respaldos', description: 'Crear y restaurar respaldos', category: 'Sistema' },
  
  // Notificaciones
  { id: 'notifications.manage', name: 'Gestionar Notificaciones', description: 'Configurar notificaciones del sistema', category: 'Notificaciones' },
];

// Definición de roles con sus permisos
export const ROLES: Role[] = [
  {
    id: 'admin',
    name: 'Administrador',
    description: 'Acceso completo al sistema',
    color: 'bg-red-500',
    icon: '👑',
    permissions: PERMISSIONS.map(p => p.id) // Todos los permisos
  },
  {
    id: 'supervisor',
    name: 'Supervisor',
    description: 'Supervisión y gestión de emergencias',
    color: 'bg-blue-500',
    icon: '👨‍💼',
    permissions: [
      'emergency.view', 'emergency.resolve', 'emergency.cancel', 'emergency.assign', 'emergency.attend',
      'dashboard.view', 'dashboard.analytics', 'dashboard.map',
      'users.view', 'system.audit', 'notifications.manage'
    ]
  },
  {
    id: 'operator',
    name: 'Operador',
    description: 'Operación diaria de emergencias',
    color: 'bg-green-500',
    icon: '👨‍💻',
    permissions: [
      'emergency.view', 'emergency.resolve', 'emergency.attend',
      'dashboard.view', 'dashboard.map',
      'notifications.manage'
    ]
  },
  {
    id: 'viewer',
    name: 'Visualizador',
    description: 'Solo lectura del sistema',
    color: 'bg-gray-500',
    icon: '👁️',
    permissions: [
      'emergency.view',
      'dashboard.view', 'dashboard.analytics', 'dashboard.map'
    ]
  }
];

// Funciones de utilidad
export const getRoleById = (roleId: UserRole): Role | undefined => {
  return ROLES.find(role => role.id === roleId);
};

export const getPermissionById = (permissionId: string): Permission | undefined => {
  return PERMISSIONS.find(permission => permission.id === permissionId);
};

export const hasPermission = (userRole: UserRole, permissionId: string): boolean => {
  const role = getRoleById(userRole);
  return role ? role.permissions.includes(permissionId) : false;
};

export const getUserPermissions = (userRole: UserRole): Permission[] => {
  const role = getRoleById(userRole);
  if (!role) return [];
  
  return PERMISSIONS.filter(permission => role.permissions.includes(permission.id));
};
