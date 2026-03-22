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
  logAction: (action: string, resource: string, details: string, success?: boolean) => Promise<void>;
  fetchAuditLogs: (filters?: any) => Promise<void>;
  auditStats: { total: number; today: number; failed: number; success: number } | null;
  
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
  const [auditStats, setAuditStats] = useState<{ total: number; today: number; failed: number; success: number } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAuditLogs = useCallback(async (filters: any = {}) => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams();
      Object.keys(filters).forEach(key => {
        if (filters[key]) queryParams.append(key, filters[key]);
      });

      const response = await fetch(`/api/audit?${queryParams.toString()}`, {
        headers: getAuthHeaders()
      });
      const data = await response.json();

      if (isAuthError(response, data)) {
        handleGlobalLogout();
        return;
      }

      if (data.success) {
        setAuditLogs(data.data);
        setAuditStats(data.stats);
        setError(null);
      } else {
        // Manejar error de índice o cualquier otro error de API
        const errorData = data.error;
        let errorMsg = 'Error al obtener logs';
        
        if (data.indexLink) {
          errorMsg = `FirestoreIndexLink:${data.indexLink}`;
        } else if (typeof errorData === 'string') {
          errorMsg = errorData;
        } else if (errorData && typeof errorData === 'object') {
          errorMsg = errorData.message || JSON.stringify(errorData);
        }
        
        setError(errorMsg);
      }
    } catch (error) {
      console.error('Error fetching audit logs:', error);
      setError('Error de conexión al servidor');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logAction = useCallback(async (action: string, resource: string, details: string, success: boolean = true) => {
    // Nota: El log lo hace el backend automáticamente en las rutas API
    console.log(`[Audit] ${action} on ${resource}: ${details} (Success: ${success})`);
    
    // Solo refrescamos los logs si la acción fue exitosa, para mostrar el cambio reflejado por el backend
    if (success) {
      setTimeout(() => fetchAuditLogs(), 500); 
    }
  }, [fetchAuditLogs]);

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
          // console.log para debug si es necesario
          
          // Cargar usuarios solo si es admin
          if (user.role === 'admin') {
            fetchUsers().then(fetchedUsers => setUsers(fetchedUsers));
          }
        } else {
          localStorage.removeItem('userSession');
          localStorage.removeItem('currentUser');
        }
      } catch (error) {
        console.error('Error al restaurar sesión:', error);
        localStorage.removeItem('userSession');
        localStorage.removeItem('currentUser');
      }
    }
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (!response.ok) {
        const errorData = data.error;
        let errorMsg = 'Credenciales inválidas';
        
        if (typeof errorData === 'string') {
          errorMsg = errorData;
        } else if (errorData && typeof errorData === 'object') {
          // Extraer mensaje si es un objeto de error de Firestore/Quota
          errorMsg = errorData.message || errorData.details || JSON.stringify(errorData);
        }
        
        setError(errorMsg);
        return false;
      }

      const { token, user: backendUser } = data;

      const mappedUser: User = {
        id: backendUser.id || `user_${Date.now()}`,
        username: backendUser.username,
        email: `${backendUser.username}@emergency.com`,
        firstName: (backendUser.username || 'User').charAt(0).toUpperCase() + (backendUser.username || 'User').slice(1),
        lastName: 'User',
        role: backendUser.role as any,
        avatar: backendUser.role === 'admin' ? '👑' : '👨‍💻',
        isActive: true,
        lastLogin: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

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

      setCurrentUser(mappedUser);
      setUserSession(session);
      webSocketService.setToken(token);
      // webSocketService.reconnect() ya es llamado por setToken()

      localStorage.setItem('currentUser', JSON.stringify(mappedUser));
      localStorage.setItem('userSession', JSON.stringify(session));
      localStorage.setItem('authToken', token);

      // Cargar lista de usuarios tras login exitoso (solo admins)
      if (mappedUser.role === 'admin') {
        const fetchedUsers = await fetchUsers();
        setUsers(fetchedUsers);
      }
      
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
          password: 'password123'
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
      return true;
    } finally {
      setIsLoading(false);
    }
  };

  const toggleUserStatus = async (userId: string): Promise<User> => {
    const user = users.find(u => u.id === userId);
    if (!user) throw new Error('Usuario no encontrado');
    return updateUser(userId, { isActive: !user.isActive });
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

  const value: UserContextType = {
    currentUser,
    userSession,
    users,
    auditLogs,
    auditStats,
    login,
    logout,
    createUser,
    updateUser,
    deleteUser,
    toggleUserStatus,
    hasPermission: hasPermissionCheck,
    canAccess,
    logAction,
    fetchAuditLogs,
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
