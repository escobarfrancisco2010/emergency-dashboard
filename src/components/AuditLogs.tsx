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
  const { auditLogs, users, fetchAuditLogs, auditStats, isLoading, error } = useUser();

  const [filters, setFilters] = useState({
    userId: '',
    action: '',
    resource: '',
    dateFrom: '',
    dateTo: '',
    success: 'all',
    page: 1,
    limit: 50
  });

  // Acciones disponibles para filtrar
  const actions = [
    'user_login', 'user_logout', 'user_created', 'user_updated', 'user_deleted',
    'emergency_resolve_request', 'emergency_cancel_request', 'emergency_attend',
    'emergency_comment', 'session_restored', 'session_expired'
  ];

  // Recursos disponibles para filtrar
  const resources = [
    'authentication', 'users', 'emergencies', 'dashboard', 'system', 'security'
  ];

  useEffect(() => {
    fetchAuditLogs(filters);
  }, [fetchAuditLogs, filters]);

  const getActionIcon = (action: string) => {
    const iconBaseClass = "w-5 h-5 opacity-70";
    
    switch(action) {
      case 'user_login':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>;
      case 'user_logout':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>;
      case 'user_created':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>;
      case 'user_updated':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>;
      case 'user_deleted':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>;
      case 'emergency_resolve_request':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
      case 'emergency_cancel_request':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
      case 'emergency_attend':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>;
      case 'emergency_comment':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>;
      case 'session_restored':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>;
      case 'session_expired':
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>;
      default:
        return <svg className={iconBaseClass} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>;
    }
  };

  const getActionName = (action: string) => {
    const actionNames: { [key: string]: string } = {
      'user_login': 'Inicio de Sesión',
      'user_logout': 'Cierre de Sesión',
      'user_created': 'Usuario Creado',
      'user_updated': 'Usuario Actualizado',
      'user_deleted': 'Usuario Eliminado',
      'emergency_resolve_request': 'Solicitud de Resolución',
      'emergency_cancel_request': 'Solicitud de Cancelación',
      'emergency_attend': 'Emergencia Atendida',
      'emergency_comment': 'Comentario Agregado',
      'session_restored': 'Sesión Restaurada',
      'session_expired': 'Sesión Expirada'
    };

    return actionNames[action] || action.replace('_', ' ').toUpperCase();
  };

  const getResourceName = (resource: string) => {
    const resourceNames: { [key: string]: string } = {
      'authentication': 'Autenticación',
      'users': 'Usuarios',
      'emergencies': 'Emergencias',
      'dashboard': 'Dashboard',
      'system': 'Sistema',
      'security': 'Seguridad'
    };

    return resourceNames[resource] || (resource ? resource.charAt(0).toUpperCase() + resource.slice(1) : 'Desconocido');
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

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && (!auditStats || newPage <= Math.ceil(auditStats.total / filters.limit))) {
      setFilters(prev => ({ ...prev, page: newPage }));
    }
  };

  const handleLimitChange = (newLimit: number) => {
    setFilters(prev => ({ ...prev, limit: newLimit, page: 1 }));
  };

  const clearFilters = () => {
    setFilters({
      userId: '',
      action: '',
      resource: '',
      dateFrom: '',
      dateTo: '',
      success: 'all',
      page: 1,
      limit: 50
    });
  };

  const exportLogs = () => {
    const csvContent = [
      'Fecha,Hora,Usuario,Acción,Recurso,Detalles,Éxito,IP',
      ...auditLogs.map((log: AuditLog) => {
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
          : 'bg-white border-slate-200 shadow-slate-100'
          }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Total Logs</p>
              <p className={`text-3xl font-bold ${classes.textPrimary}`}>{auditStats?.total || 0}</p>
            </div>
            <div className="text-4xl opacity-50">📋</div>
          </div>
        </div>

        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/20'
          : 'bg-white border-slate-200 shadow-slate-100'
          }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Exitosos</p>
              <p className={`text-3xl font-bold text-emerald-500`}>
                {auditStats?.success || 0}
              </p>
            </div>
            <div className="text-4xl opacity-50">✅</div>
          </div>
        </div>

        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/20'
          : 'bg-white border-slate-200 shadow-slate-100'
          }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Fallidos</p>
              <p className={`text-3xl font-bold text-rose-500`}>
                {auditStats?.failed || 0}
              </p>
            </div>
            <div className="text-4xl opacity-50">❌</div>
          </div>
        </div>

        <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg transition-all duration-500 hover:scale-[1.02] ${isDarkMode
          ? 'bg-white/[0.01] border-white/5 shadow-black/20'
          : 'bg-white border-slate-200 shadow-slate-100'
          }`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`text-sm ${classes.textSecondary} mb-1`}>Hoy</p>
              <p className={`text-3xl font-bold text-sky-500`}>
                {auditStats?.today || 0}
              </p>
            </div>
            <div className="text-4xl opacity-50">📅</div>
          </div>
        </div>
      </div>

      {/* Filtros */}
      <div className={`backdrop-blur-3xl rounded-3xl p-6 border shadow-lg ${isDarkMode
        ? 'bg-white/[0.01] border-white/5 shadow-black/20'
        : 'bg-white border-slate-100 shadow-slate-100'
        }`}>
        <h3 className={`text-lg font-semibold ${classes.textPrimary} mb-4`}>Filtros</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <div>
            <label className={`block text-sm font-medium ${classes.textPrimary} mb-2`}>
              Usuario
            </label>
            <select
              value={filters.userId}
              onChange={(e) => setFilters(prev => ({ ...prev, userId: e.target.value, page: 1 }))}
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
              onChange={(e) => setFilters(prev => ({ ...prev, action: e.target.value, page: 1 }))}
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
              onChange={(e) => setFilters(prev => ({ ...prev, resource: e.target.value, page: 1 }))}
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
              onChange={(e) => setFilters(prev => ({ ...prev, success: e.target.value, page: 1 }))}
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
              onChange={(e) => setFilters(prev => ({ ...prev, dateFrom: e.target.value, page: 1 }))}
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
              onChange={(e) => setFilters(prev => ({ ...prev, dateTo: e.target.value, page: 1 }))}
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
            Mostrando {auditLogs.length} registros
          </div>
        </div>
      </div>

      {/* Tabla de Logs */}
      <div className={`backdrop-blur-3xl rounded-[2rem] border shadow-2xl overflow-hidden ${isDarkMode
        ? 'bg-white/[0.01] border-white/5 shadow-black/40'
        : 'bg-white border-slate-200 shadow-slate-100'
        }`}>
        <div className="flex-1 min-h-[400px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 space-y-4">
              <div className="w-12 h-12 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin"></div>
              <p className={`${classes.textSecondary} font-medium animate-pulse`}>Sincronizando con Firebase...</p>
            </div>
          ) : error && error.startsWith('FirestoreIndexLink:') ? (
            <div className="flex flex-col items-center justify-center py-20 px-8 text-center space-y-6">
              <div className="text-6xl">⚙️</div>
              <div className="max-w-md">
                <h3 className={`text-xl font-bold ${classes.textPrimary} mb-4`}>Se requiere un Índice de Firebase</h3>
                <p className={`${classes.textSecondary} mb-8 leading-relaxed`}>
                  Para usar estos filtros combinados, Firestore requiere un índice compuesto. 
                  Puedes crearlo automáticamente haciendo clic en el siguiente botón:
                </p>
                <a 
                  href={error.split('FirestoreIndexLink:')[1]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-2xl font-black tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-blue-500/25"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                  <span>CREAR ÍNDICE EN FIREBASE</span>
                </a>
                <p className={`text-[10px] ${classes.textSecondary} mt-8 opacity-50 uppercase tracking-widest`}>
                  El proceso tardará unos minutos en completarse
                </p>
              </div>
            </div>
          ) : auditLogs.length > 0 ? (
            <div className={`divide-y ${isDarkMode ? 'divide-white/5' : 'divide-slate-200/50'}`}>
              {auditLogs.map((log: AuditLog, index: number) => {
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

        {/* Paginación */}
        {auditStats && auditStats.total > 0 && !isLoading && (
          <div className={`p-6 border-t ${isDarkMode ? 'border-white/5 bg-white/[0.02]' : 'border-slate-100 bg-slate-50/50'} flex flex-col md:flex-row items-center justify-between gap-4`}>
            <div className={`flex items-center space-x-4 text-sm ${classes.textSecondary}`}>
              <div className="flex items-center space-x-2">
                <span>Mostrar:</span>
                <select
                  value={filters.limit}
                  onChange={(e) => handleLimitChange(parseInt(e.target.value))}
                  className={`px-2 py-1 rounded-lg backdrop-blur-md border transition-all duration-200 ${isDarkMode ? 'bg-white/5 border-white/10 text-white' : 'bg-white border-slate-200 text-slate-900'} focus:outline-none`}
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
              <span>
                Mostrando {((filters.page - 1) * filters.limit) + 1} - {Math.min(filters.page * filters.limit, auditStats.total)} de {auditStats.total}
              </span>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => handlePageChange(filters.page - 1)}
                disabled={filters.page === 1}
                className={`p-2 rounded-xl border transition-all duration-200 ${filters.page === 1
                  ? 'opacity-30 cursor-not-allowed'
                  : `hover:scale-105 active:scale-95 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50'}`
                  } ${classes.textPrimary}`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>

              <div className="flex items-center space-x-1">
                {[...Array(Math.min(5, Math.ceil(auditStats.total / filters.limit)))].map((_, i) => {
                  const totalPages = Math.ceil(auditStats.total / filters.limit);
                  let pageNum = filters.page;
                  
                  // Lógica simple para mostrar páginas cercanas
                  if (filters.page <= 3) pageNum = i + 1;
                  else if (filters.page >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = filters.page - 2 + i;

                  if (pageNum < 1 || pageNum > totalPages) return null;

                  return (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-10 h-10 rounded-xl border transition-all duration-200 font-medium ${filters.page === pageNum
                        ? 'bg-blue-500 border-blue-500 text-white shadow-lg shadow-blue-500/30'
                        : `hover:scale-105 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50'} ${classes.textPrimary}`
                        }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => handlePageChange(filters.page + 1)}
                disabled={filters.page >= Math.ceil(auditStats.total / filters.limit)}
                className={`p-2 rounded-xl border transition-all duration-200 ${filters.page >= Math.ceil(auditStats.total / filters.limit)
                  ? 'opacity-30 cursor-not-allowed'
                  : `hover:scale-105 active:scale-95 ${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50'}`
                  } ${classes.textPrimary}`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
