import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User, UserSession, AuditLog, UserRole, hasPermission } from '../types/User';
import { webSocketService } from '../services/WebSocketService';
import { isAuthError, handleGlobalLogout, getAuthHeaders } from '../utils/apiUtils';

interface UserContextType {
  currentUser: User | null;
  userSession: UserSession | null;
  users: User[];
  auditLogs: AuditLog[];
  
  // Funciones de autenticación
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  
  // Funciones de gestión de usuarios
  createUser: (userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>) => Promise<User>;
  updateUser: (userId: string, userData: Partial<User>) => Promise<User>;
  deleteUser: (userId: string) => Promise<boolean>;
  toggleUserStatus: (userId: string) => Promise<User>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
  resetUserPassword: (userId: string, newPassword: string) => Promise<boolean>;
  
  // Funciones de permisos
  hasPermission: (permission: string) => boolean;
  canAccess: (resource: string) => boolean;
  
  // Funciones de auditoría
  logAction: (action: string, resource: string, details: string, success?: boolean) => void;
  getAuditLogs: (filters?: { userId?: string; dateFrom?: string; dateTo?: string }) => AuditLog[];
  
  // Estados de carga
  isLoading: boolean;
  error: string | null;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const fetchUsers = async () => {
    try {
      const response = await fetch('/api/users/', {
        headers: getAuthHeaders()
      });
      const data = await response.json();
      
      if (isAuthError(response, data)) {
        handleGlobalLogout();
        return [];
      }

      if (data.success) {
        // Normalizar usuarios para asegurar campos obligatorios en la UI
        return data.data.map((u: any) => ({
          ...u,
          firstName: u.firstName || u.username || 'Usuario',
          lastName: u.lastName || '',
          email: u.email || `${u.username || 'user'}@emergency.com`,
          isActive: u.isActive !== undefined ? u.isActive : true
        }));
      }
      return [];
    } catch (error) {
      console.error('Error fetching users:', error);
      return [];
    }
  };

interface UserProviderProps {
  children: ReactNode;
}

export const UserProvider: React.FC<UserProviderProps> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [userSession, setUserSession] = useState<UserSession | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const logAction = useCallback((action: string, resource: string, details: string, success: boolean = true) => {
    const newLog: AuditLog = {
      id: `log_${Date.now()}_${Math.random()}`,
      userId: currentUser?.id || 'system',
      username: currentUser?.username || 'system',
      action,
      resource,
      details,
      timestamp: new Date().toISOString(),
      ipAddress: '192.168.1.100', // Se obtendría del cliente
      success
    };

    setAuditLogs(prev => [newLog, ...prev].slice(0, 1000)); // Mantener solo los últimos 1000 logs
  }, [currentUser]);

  const generateSampleAuditLogs = useCallback(() => {
    const sampleLogs: AuditLog[] = [
      {
        id: '1',
        userId: '1',
        username: 'admin',
        action: 'user_login',
        resource: 'authentication',
        details: 'Inicio de sesión exitoso',
        timestamp: new Date().toISOString(),
        ipAddress: '192.168.1.100',
        success: true
      },
      {
        id: '2',
        userId: '2',
        username: 'supervisor1',
        action: 'emergency_resolved',
        resource: 'emergency',
        details: 'Emergencia ID: EMG-001 marcada como resuelta',
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        ipAddress: '192.168.1.101',
        success: true
      },
      {
        id: '3',
        userId: '3',
        username: 'operator1',
        action: 'emergency_attended',
        resource: 'emergency',
        details: 'Emergencia ID: EMG-002 marcada como en atención',
        timestamp: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
        ipAddress: '192.168.1.102',
        success: true
      },
      {
        id: '4',
        userId: '5',
        username: 'viewer1',
        action: 'unauthorized_access',
        resource: 'users',
        details: 'Intento de acceso a gestión de usuarios sin permisos',
        timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        ipAddress: '192.168.1.105',
        success: false
      }
    ];
    
    setAuditLogs(sampleLogs);
  }, []);

  // Cargar sesión desde localStorage al iniciar
  useEffect(() => {
    const savedSession = localStorage.getItem('userSession');
    const savedUser = localStorage.getItem('currentUser');
    
    if (savedSession && savedUser) {
      try {
        const session = JSON.parse(savedSession);
        const user = JSON.parse(savedUser);
        
        // Verificar que la sesión no haya expirado (24 horas)
        const sessionTime = new Date(session.loginTime).getTime();
        const now = new Date().getTime();
        const hoursPassed = (now - sessionTime) / (1000 * 60 * 60);
        
        if (hoursPassed < 24) {
          const authToken = localStorage.getItem('authToken');
          if (authToken) {
            webSocketService.setToken(authToken);
            webSocketService.reconnect();
          }
          setUserSession(session);
          setCurrentUser(user);
          logAction('session_restored', 'authentication', 'Sesión restaurada desde localStorage');
          
          // Cargar usuarios reales
          fetchUsers().then(fetchedUsers => setUsers(fetchedUsers));
        } else {
          // Sesión expirada
          localStorage.removeItem('userSession');
          localStorage.removeItem('currentUser');
          logAction('session_expired', 'authentication', 'Sesión expirada automáticamente');
        }
      } catch (error) {
        console.error('Error al restaurar sesión:', error);
        localStorage.removeItem('userSession');
        localStorage.removeItem('currentUser');
      }
    }

    // Generar logs de ejemplo
    generateSampleAuditLogs();
  }, []); // Run only once on mount to avoid circular dependencies with callbacks that depend on currentUser


  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      // Llamada real a la API de autenticación
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Credenciales inválidas');
        logAction('failed_login', 'authentication', `Intento de login fallido para usuario: ${username}`, false);
        return false;
      }

      const { token, user: backendUser } = data;

      // Mapear el usuario del backend al formato del frontend
      const mappedUser: User = {
        id: `user_${Date.now()}`,
        username: backendUser.username,
        email: `${backendUser.username}@emergency.com`,
        firstName: backendUser.username.charAt(0).toUpperCase() + backendUser.username.slice(1),
        lastName: 'Admin',
        role: backendUser.role as any,
        avatar: backendUser.role === 'admin' ? '👑' : '👨‍💻',
        isActive: true,
        lastLogin: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      // Crear sesión
      const session: UserSession = {
        id: `session_${Date.now()}`,
        userId: mappedUser.id,
        username: mappedUser.username,
        role: mappedUser.role,
        permissions: [],
        loginTime: new Date().toISOString(),
        lastActivity: new Date().toISOString(),
        ipAddress: '127.0.0.1',
        userAgent: navigator.userAgent
      };

      // Actualizar estados
      setCurrentUser(mappedUser);
      setUserSession(session);
      
      // Configurar WebSocket con el nuevo token
      webSocketService.setToken(token);
      webSocketService.reconnect();

      // Guardar en localStorage
      localStorage.setItem('currentUser', JSON.stringify(mappedUser));
      localStorage.setItem('userSession', JSON.stringify(session));
      localStorage.setItem('authToken', token);

      logAction('user_login', 'authentication', 'Inicio de sesión exitoso');
      
      // Cargar lista de usuarios tras login exitoso
      const fetchedUsers = await fetchUsers();
      setUsers(fetchedUsers);
      
      return true;
    } catch (error) {
      console.error('Error en login:', error);
      setError('Error al conectar con el servidor');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    if (currentUser) {
      logAction('user_logout', 'authentication', 'Cierre de sesión');
    }

    setCurrentUser(null);
    setUserSession(null);
    webSocketService.clearToken();
    localStorage.removeItem('currentUser');
    localStorage.removeItem('userSession');
    localStorage.removeItem('authToken');
  };

  const createUser = async (userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> => {
    setIsLoading(true);
    
    try {
      const response = await fetch('/api/users/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({
          ...userData,
          password: 'password123' // Contraseña por defecto para nuevos usuarios
        })
      });

      const data = await response.json();
      
      if (isAuthError(response, data)) {
        handleGlobalLogout();
        throw new Error('Sesión expirada');
      }

      if (!data.success) throw new Error(data.error || 'Error al crear usuario');

      const newUser = data.data;
      setUsers(prev => [...prev, newUser]);
      logAction('user_created', 'users', `Usuario creado: ${newUser.username} (${newUser.role})`);
      
      return newUser;
    } finally {
      setIsLoading(false);
    }
  };

  const updateUser = async (userId: string, userData: Partial<User>): Promise<User> => {
    setIsLoading(true);
    
    try {
      const response = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify(userData)
      });

      const data = await response.json();
      
      if (isAuthError(response, data)) {
        handleGlobalLogout();
        throw new Error('Sesión expirada');
      }

      if (!data.success) throw new Error(data.error || 'Error al actualizar usuario');

      const updatedUser = data.data;
      setUsers(prev => prev.map(u => u.id === userId ? updatedUser : u));
      logAction('user_updated', 'users', `Usuario actualizado: ${updatedUser.username}`);
      
      return updatedUser;
    } finally {
      setIsLoading(false);
    }
  };

  const deleteUser = async (userId: string): Promise<boolean> => {
    setIsLoading(true);
    
    try {
      const response = await fetch(`/api/users/${userId}/`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
      });

      const data = await response.json();
      
      if (isAuthError(response, data)) {
        handleGlobalLogout();
        throw new Error('Sesión expirada');
      }

      if (!data.success) throw new Error(data.error || 'Error al eliminar usuario');

      setUsers(prev => prev.filter(u => u.id !== userId));
      logAction('user_deleted', 'users', `Usuario eliminado ID: ${userId}`);
      
      return true;
    } finally {
      setIsLoading(false);
    }
  };

  const toggleUserStatus = async (userId: string): Promise<User> => {
    const user = users.find(u => u.id === userId);
    if (!user) throw new Error('Usuario no encontrado');

    const updatedUser = await updateUser(userId, { isActive: !user.isActive });
    logAction('user_status_changed', 'users', `Estado de usuario cambiado: ${updatedUser.username} - ${updatedUser.isActive ? 'Activo' : 'Inactivo'}`);
    
    return updatedUser;
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/users/change-password/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({ currentPassword, newPassword })
      });

      const data = await response.json();

      if (isAuthError(response, data)) {
        handleGlobalLogout();
        throw new Error('Sesión expirada');
      }

      if (!data.success) throw new Error(data.error || 'Error al cambiar contraseña');
      
      logAction('password_changed', 'security', 'Usuario cambió su propia contraseña');
      return true;
    } finally {
      setIsLoading(false);
    }
  };

  const resetUserPassword = async (userId: string, newPassword: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/users/${userId}/reset-password/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        },
        body: JSON.stringify({ newPassword })
      });

      const data = await response.json();
      
      if (isAuthError(response, data)) {
        handleGlobalLogout();
        throw new Error('Sesión expirada');
      }

      if (!data.success) throw new Error(data.error || 'Error al resetear contraseña');
      
      logAction('password_reset', 'security', `Administrador reseteó contraseña de usuario ID: ${userId}`);
      return true;
    } finally {
      setIsLoading(false);
    }
  };

  const hasPermissionCheck = (permission: string): boolean => {
    if (!currentUser) return false;
    return hasPermission(currentUser.role, permission);
  };

  const canAccess = (resource: string): boolean => {
    if (!currentUser) return false;
    
    // Mapeo de recursos a permisos
    const resourcePermissions: { [key: string]: string } = {
      'dashboard': 'dashboard.view',
      'analytics': 'dashboard.analytics',
      'map': 'dashboard.map',
      'users': 'users.view',
      'settings': 'system.settings',
      'audit': 'system.audit'
    };

    const requiredPermission = resourcePermissions[resource];
    return requiredPermission ? hasPermissionCheck(requiredPermission) : false;
  };


  const getAuditLogs = (filters?: { userId?: string; dateFrom?: string; dateTo?: string }): AuditLog[] => {
    let filteredLogs = [...auditLogs];

    if (filters?.userId) {
      filteredLogs = filteredLogs.filter(log => log.userId === filters.userId);
    }

    if (filters?.dateFrom) {
      filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) >= new Date(filters.dateFrom!));
    }

    if (filters?.dateTo) {
      filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) <= new Date(filters.dateTo!));
    }

    return filteredLogs;
  };

  const value: UserContextType = {
    currentUser,
    userSession,
    users,
    auditLogs,
    login,
    logout,
    createUser,
    updateUser,
    deleteUser,
    toggleUserStatus,
    hasPermission: hasPermissionCheck,
    canAccess,
    logAction,
    getAuditLogs,
    changePassword,
    resetUserPassword,
    isLoading,
    error
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser debe ser usado dentro de un UserProvider');
  }
  return context;
};
