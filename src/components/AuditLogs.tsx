import React, { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useTheme } from '../contexts/ThemeContext';
import { useUser } from '../contexts/UserContext';
import { getThemeClasses } from '../utils/themeUtils';
import { AuditLog } from '../types/User';

interface AuditLogsProps {
  onBack?: () => void;
}

const AuditLogs: React.FC<AuditLogsProps> = ({ onBack }) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);
  const { auditLogs, users, getAuditLogs } = useUser();

  const [filteredLogs, setFilteredLogs] = useState<AuditLog[]>([]);
  const [filters, setFilters] = useState({
    userId: '',
    action: '',
    resource: '',
    dateFrom: '',
    dateTo: '',
    success: 'all'
  });

  // Acciones disponibles para filtrar
  const actions = [
    'user_login', 'user_logout', 'user_created', 'user_updated', 'user_deleted',
    'user_status_changed', 'emergency_resolved', 'emergency_attended',
    'emergency_cancelled', 'emergency_assigned', 'unauthorized_access',
    'session_restored', 'session_expired'
  ];

  // Recursos disponibles para filtrar
  const resources = [
    'authentication', 'users', 'emergency', 'dashboard', 'system', 'settings'
  ];

  const applyFilters = useCallback(() => {
    let logs = getAuditLogs({
      userId: filters.userId || undefined,
      dateFrom: filters.dateFrom || undefined,
      dateTo: filters.dateTo || undefined
    });

    // Filtrar por acción
    if (filters.action) {
      logs = logs.filter(log => log.action === filters.action);
    }

    // Filtrar por recurso
    if (filters.resource) {
      logs = logs.filter(log => log.resource === filters.resource);
    }

    // Filtrar por éxito/fallo
    if (filters.success !== 'all') {
      logs = logs.filter(log => log.success === (filters.success === 'success'));
    }

    setFilteredLogs(logs);
  }, [getAuditLogs, filters.userId, filters.dateFrom, filters.dateTo, filters.action, filters.resource, filters.success]);

  useEffect(() => {
    applyFilters();
  }, [applyFilters, auditLogs]);

  const getActionIcon = (action: string) => {
    const actionIcons: { [key: string]: string } = {
      'user_login': '🔐',
      'user_logout': '🚪',
      'user_created': '➕',
      'user_updated': '✏️',
      'user_deleted': '🗑️',
      'user_status_changed': '🔄',
      'emergency_resolved': '✅',
      'emergency_attended': '👨‍⚕️',
      'emergency_cancelled': '❌',
      'emergency_assigned': '📋',
      'unauthorized_access': '⚠️',
      'session_restored': '🔄',
      'session_expired': '⏰'
    };

    return actionIcons[action] || '📝';
  };

  const getActionName = (action: string) => {
    const actionNames: { [key: string]: string } = {
      'user_login': 'Inicio de Sesión',
      'user_logout': 'Cierre de Sesión',
      'user_created': 'Usuario Creado',
      'user_updated': 'Usuario Actualizado',
      'user_deleted': 'Usuario Eliminado',
      'user_status_changed': 'Estado Cambiado',
      'emergency_resolved': 'Emergencia Resuelta',
      'emergency_attended': 'Emergencia Atendida',
      'emergency_cancelled': 'Emergencia Cancelada',
      'emergency_assigned': 'Emergencia Asignada',
      'unauthorized_access': 'Acceso No Autorizado',
      'session_restored': 'Sesión Restaurada',
      'session_expired': 'Sesión Expirada'
    };

    return actionNames[action] || action.replace('_', ' ').toUpperCase();
  };

  const getResourceName = (resource: string) => {
    const resourceNames: { [key: string]: string } = {
      'authentication': 'Autenticación',
      'users': 'Usuarios',
      'emergency': 'Emergencias',
      'dashboard': 'Dashboard',
      'system': 'Sistema',
      'settings': 'Configuración'
    };

    return resourceNames[resource] || resource.charAt(0).toUpperCase() + resource.slice(1);
  };

  const getSuccessIcon = (success: boolean) => {
    return success ? (
      <span className="text-green-500">✓</span>
    ) : (
      <span className="text-red-500">✗</span>
    );
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? `${user.firstName} ${user.lastName}` : 'Usuario desconocido';
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return {
      date: format(date, 'dd/MM/yyyy', { locale: es }),
      time: format(date, 'HH:mm:ss', { locale: es }),
      relative: getRelativeTime(date)
    };
  };

  const getRelativeTime = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 1) return 'Ahora mismo';
    if (diffMinutes < 60) return `Hace ${diffMinutes} minutos`;
    if (diffHours < 24) return `Hace ${diffHours} horas`;
    if (diffDays < 7) return `Hace ${diffDays} días`;

    return format(date, 'dd/MM/yyyy', { locale: es });
  };

  const clearFilters = () => {
    setFilters({
      userId: '',
      action: '',
      resource: '',
      dateFrom: '',
      dateTo: '',
      success: 'all'
    });
  };

  const exportLogs = () => {
    const csvContent = [
      'Fecha,Hora,Usuario,Acción,Recurso,Detalles,Éxito,IP',
      ...filteredLogs.map(log => {
        const { date, time } = formatTimestamp(log.timestamp);
        return [
          date,
          time,
          log.username,
          getActionName(log.action),
          getResourceName(log.resource),
          `"${log.details.replace(/"/g, '""')}"`,
          log.success ? 'Sí' : 'No',
          log.ipAddress || ''
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `audit_logs_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className={`space-y-8 p-8 animate-fade-in`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-3xl font-bold ${classes.textPrimary} mb-2`}>
            📋 Logs de Auditoría
          </h1>
          <p className={`${classes.textSecondary}`}>
            Registro completo de actividades del sistema
          </p>
        </div>

        <div className="flex items-center space-x-4">
          <button
            onClick={exportLogs}
            className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl hover:scale-105 shadow-lg shadow-emerald-500/20 transition-all duration-300 flex items-center space-x-2"
          >
            <span>📥</span>
            <span>Exportar CSV</span>
          </button>

          {onBack && (
            <button
              onClick={onBack}
              className={`px-6 py-3 rounded-xl backdrop-blur-md transition-all duration-300 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-slate-100 border-slate-200 hover:bg-slate-200'} ${classes.textPrimary} flex items-center space-x-2`}
            >
              <span>←</span>
              <span>Volver</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/20'
          : 'bg-white/30 border-white/40 shadow-slate-200/40'
          }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Total Logs</p>
              <p className={`text-3xl font-bold ${classes.textPrimary}`}>{auditLogs.length}</p>
            </div>
            <div className="text-4xl">📋</div>
          </div>
        </div>

        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/20'
          : 'bg-white/30 border-white/40 shadow-slate-200/40'
          }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Exitosos</p>
              <p className={`text-3xl font-bold text-green-500`}>
                {auditLogs.filter(log => log.success).length}
              </p>
            </div>
            <div className="text-4xl">✅</div>
          </div>
        </div>

        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/20'
          : 'bg-white/30 border-white/40 shadow-slate-200/40'
          }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Fallidos</p>
              <p className={`text-3xl font-bold text-red-500`}>
                {auditLogs.filter(log => !log.success).length}
              </p>
            </div>
            <div className="text-4xl">❌</div>
          </div>
        </div>

        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/20'
          : 'bg-white/30 border-white/40 shadow-slate-200/40'
          }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Hoy</p>
              <p className={`text-3xl font-bold text-blue-500`}>
                {auditLogs.filter(log => {
                  const logDate = new Date(log.timestamp);
                  const today = new Date();
                  return logDate.toDateString() === today.toDateString();
                }).length}
              </p>
            </div>
            <div className="text-4xl">📅</div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg ${isDarkMode
        ? 'bg-white/[0.01] border-white/5 shadow-black/20'
        : 'bg-white/30 border-white/40 shadow-slate-200/40'
        }`}>
        <h3 className={`text-lg font-semibold ${classes.textPrimary} mb-4`}>Filtros</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Usuario
            </label>
            <select
              value={filters.userId}
              onChange={(e) => setFilters(prev => ({ ...prev, userId: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl backdrop-blur-md border transition-all duration-200 ${isDarkMode ? 'bg-white/5 border-white/10 text-white hover:bg-white/10 focus:bg-white/10' : 'bg-white/60 border-slate-200 text-slate-900 hover:bg-white/80'} focus:outline-none focus:ring-2 focus:ring-blue-500/50`}
            >
              <option value="">Todos</option>
              {users.map(user => (
                <option key={user.id} value={user.id}>
                  {user.firstName} {user.lastName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Acción
            </label>
            <select
              value={filters.action}
              onChange={(e) => setFilters(prev => ({ ...prev, action: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl backdrop-blur-md border transition-all duration-200 ${isDarkMode ? 'bg-white/5 border-white/10 text-white hover:bg-white/10 focus:bg-white/10' : 'bg-white/60 border-slate-200 text-slate-900 hover:bg-white/80'} focus:outline-none focus:ring-2 focus:ring-blue-500/50`}
            >
              <option value="">Todas</option>
              {actions.map(action => (
                <option key={action} value={action}>
                  {getActionIcon(action)} {getActionName(action)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Recurso
            </label>
            <select
              value={filters.resource}
              onChange={(e) => setFilters(prev => ({ ...prev, resource: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl backdrop-blur-md border transition-all duration-200 ${isDarkMode ? 'bg-white/5 border-white/10 text-white hover:bg-white/10 focus:bg-white/10' : 'bg-white/60 border-slate-200 text-slate-900 hover:bg-white/80'} focus:outline-none focus:ring-2 focus:ring-blue-500/50`}
            >
              <option value="">Todos</option>
              {resources.map(resource => (
                <option key={resource} value={resource}>
                  {getResourceName(resource)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Estado
            </label>
            <select
              value={filters.success}
              onChange={(e) => setFilters(prev => ({ ...prev, success: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl backdrop-blur-md border transition-all duration-200 ${isDarkMode ? 'bg-white/5 border-white/10 text-white hover:bg-white/10 focus:bg-white/10' : 'bg-white/60 border-slate-200 text-slate-900 hover:bg-white/80'} focus:outline-none focus:ring-2 focus:ring-blue-500/50`}
            >
              <option value="all">Todos</option>
              <option value="success">Exitosos</option>
              <option value="failure">Fallidos</option>
            </select>
          </div>

          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Desde
            </label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl backdrop-blur-md border transition-all duration-200 ${isDarkMode ? 'bg-white/5 border-white/10 text-white hover:bg-white/10' : 'bg-white/60 border-slate-200 text-slate-900 hover:bg-white/80'} focus:outline-none focus:ring-2 focus:ring-blue-500/50`}
            />
          </div>

          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Hasta
            </label>
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value }))}
              className={`w-full px-3 py-2 rounded-xl backdrop-blur-md border transition-all duration-200 ${isDarkMode ? 'bg-white/5 border-white/10 text-white hover:bg-white/10' : 'bg-white/60 border-slate-200 text-slate-900 hover:bg-white/80'} focus:outline-none focus:ring-2 focus:ring-blue-500/50`}
            />
          </div>
        </div>

        <div className="flex items-center justify-between mt-4">
          <button
            onClick={clearFilters}
            className={`px-4 py-2 rounded-xl ${classes.bgTertiary} ${classes.textSecondary} hover:${classes.textPrimary} transition-colors`}
          >
            Limpiar Filtros
          </button>

          <div className={`text-sm ${classes.textSecondary}`}>
            Mostrando {filteredLogs.length} de {auditLogs.length} registros
          </div>
        </div>
      </div>

      {/* Tabla de Logs */}
      <div className={`backdrop-blur-3xl rounded-[2rem] border shadow-2xl overflow-hidden ${isDarkMode
        ? 'bg-white/[0.01] border-white/5 shadow-black/40'
        : 'bg-white/30 border-white/40 shadow-slate-200/40'
        }`}>
        <div className="flex-1">
          {filteredLogs.length > 0 ? (
            <div className={`divide-y ${isDarkMode ? 'divide-white/5' : 'divide-slate-200/50'}`}>
              {filteredLogs.map((log, index) => {
                const { date, time, relative } = formatTimestamp(log.timestamp);

                return (
                  <div key={log.id} className={`p-6 transition-colors ${isDarkMode ? 'hover:bg-white/[0.05]' : 'hover:bg-white/40'}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4 flex-1">
                        <div className="text-2xl">{getActionIcon(log.action)}</div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-3 mb-2">
                            <h3 className={`font-semibold ${classes.textPrimary}`}>
                              {getActionName(log.action)}
                            </h3>
                            <span className={`px-2 py-1 text-xs rounded-full ${classes.bgTertiary} ${classes.textSecondary}`}>
                              {getResourceName(log.resource)}
                            </span>
                            {getSuccessIcon(log.success)}
                          </div>

                          <p className={`${classes.textSecondary} text-sm mb-2`}>
                            {log.details}
                          </p>

                          <div className="flex items-center space-x-4 text-xs">
                            <span className={`${classes.textSecondary}`}>
                              👤 {getUserName(log.userId)} (@{log.username})
                            </span>
                            {log.ipAddress && (
                              <span className={`${classes.textSecondary}`}>
                                🌐 {log.ipAddress}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right text-sm">
                        <div className={`font-medium ${classes.textPrimary}`}>
                          {relative}
                        </div>
                        <div className={`${classes.textSecondary}`}>
                          {date} {time}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className={`text-center py-12 ${classes.textSecondary}`}>
              <div className="text-6xl mb-4">📋</div>
              <p className="text-lg">No se encontraron logs</p>
              <p className="text-sm">Intenta cambiar los filtros de búsqueda</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AuditLogs;
