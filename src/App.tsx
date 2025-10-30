import React, { useState, useEffect } from 'react';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { UserProvider, useUser } from './contexts/UserContext';
import EmergencyDashboard from './components/EmergencyDashboard';
import UserManagement from './components/UserManagement';
import AuditLogs from './components/AuditLogs';
import NotificationBell from './components/NotificationBell';
import ConnectionStatus from './components/ConnectionStatus';
import Login from './components/Login';
import './App.css';

// Iconos simulados (en un proyecto real usarías lucide-react)
const PowerOff = () => <span className="text-white text-xl">⏻</span>;
const Moon = () => <span className="text-xl">🌙</span>;
const Sun = () => <span className="text-xl">☀️</span>;

type AppView = 'dashboard' | 'users' | 'audit';

const AppContent: React.FC = () => {
  const { isDarkMode, toggleTheme } = useTheme();
  const { currentUser, logout, hasPermission } = useUser();
  
  const [currentView, setCurrentView] = useState<AppView>('dashboard');

  const getThemeClasses = (isDarkMode: boolean) => {
    return {
      bgPrimary: isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-slate-50 to-slate-100',
      bgSecondary: isDarkMode ? 'bg-gray-800' : 'bg-white/80',
      bgTertiary: isDarkMode ? 'bg-gray-700' : 'bg-white/60',
      textPrimary: isDarkMode ? 'text-white' : 'text-gray-900',
      textSecondary: isDarkMode ? 'text-gray-300' : 'text-gray-600',
      borderPrimary: isDarkMode ? 'border-gray-700' : 'border-gray-200'
    };
  };

  const classes = getThemeClasses(isDarkMode);

  // Mostrar login si no está autenticado
  if (!currentUser) {
    return <Login />;
  }

  // Mostrar dashboard si está autenticado
  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-slate-900 via-gray-900 to-black'} font-montserrat`}>
      {/* Header Principal */}
      <header className={`fixed top-0 left-0 right-0 z-50 ${isDarkMode ? 'bg-gray-800' : 'bg-white/5'} backdrop-blur-sm border-b ${isDarkMode ? 'border-gray-700' : 'border-white/10'}`}>
        <div className="max-w-full mx-auto px-6 py-3">
          <div className="flex justify-between items-center gap-6">
            {/* Título y Subtítulo */}
            <div className="flex-shrink-0">
              <h1 className="text-2xl font-bold bg-gradient-to-r from-cyan-400 via-pink-400 to-fuchsia-500 bg-clip-text text-transparent mb-0.5 break-words">
                Sistema de Emergencias
              </h1>
              <p className={`${isDarkMode ? 'text-gray-300' : 'text-slate-400'} text-sm font-medium`}>Panel de Control en Tiempo Real</p>
            </div>
            
            {/* Central: Controles y Navegación */}
            <div className="flex items-center space-x-4 flex-1 justify-center">
              {/* Estado de Conexión */}
              <ConnectionStatus />
              
              {/* Divider */}
              <div className="w-px h-8 bg-white/10"></div>
              
              {/* Navegación de Administración */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setCurrentView('dashboard')}
                  className={`px-4 py-2 rounded-lg transition-colors text-sm ${
                    currentView === 'dashboard'
                      ? 'bg-blue-500 text-white'
                      : `${classes.bgSecondary} ${classes.textSecondary} hover:${classes.textPrimary}`
                  }`}
                  title="Dashboard Principal"
                >
                  📊 Dashboard
                </button>

                {hasPermission('users.view') && (
                  <button
                    onClick={() => setCurrentView('users')}
                    className={`px-4 py-2 rounded-lg transition-colors text-sm ${
                      currentView === 'users'
                        ? 'bg-purple-500 text-white'
                        : `${classes.bgSecondary} ${classes.textSecondary} hover:${classes.textPrimary}`
                    }`}
                    title="Gestión de Usuarios"
                  >
                    👥 Usuarios
                  </button>
                )}

                {hasPermission('system.audit') && (
                  <button
                    onClick={() => setCurrentView('audit')}
                    className={`px-4 py-2 rounded-lg transition-colors text-sm ${
                      currentView === 'audit'
                        ? 'bg-yellow-500 text-white'
                        : `${classes.bgSecondary} ${classes.textSecondary} hover:${classes.textPrimary}`
                    }`}
                    title="Logs de Auditoría"
                  >
                    📋 Logs
                  </button>
                )}
              </div>
            </div>

            {/* Derecha: Usuario y Acciones */}
            <div className="flex items-center space-x-4 flex-shrink-0">
              {/* Campanita de Notificaciones */}
              <NotificationBell />
              
              {/* Botón de Tema */}
              <button
                onClick={toggleTheme}
                className={`p-2.5 rounded-lg ${isDarkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white/10 hover:bg-white/20'} transition-colors`}
                title={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              >
                {isDarkMode ? <Sun /> : <Moon />}
              </button>
              
              {/* Divider */}
              <div className="w-px h-8 bg-white/10"></div>

              {/* Información del Usuario */}
              <div className="flex items-center space-x-2 bg-blue-500/20 px-3 py-2 rounded-lg border border-blue-500/30">
                <div className="text-lg">{currentUser.avatar || '👤'}</div>
                <div className="text-left">
                  <div className="text-blue-300 text-xs font-medium">
                    {currentUser.firstName} {currentUser.lastName}
                  </div>
                  <div className="text-blue-400 text-xs">
                    {currentUser.role}
                  </div>
                </div>
              </div>
              
              {/* Botón de Cerrar Sesión */}
              <button
                onClick={logout}
                className="flex items-center justify-center space-x-2 bg-red-500/20 px-3 py-2 rounded-lg border border-red-500/30 hover:bg-red-500/30 transition-colors"
                title="Cerrar sesión"
              >
                <PowerOff />
                <span className="text-red-300 text-xs font-medium">Salir</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="max-w-full mx-auto px-4 py-6 pt-24">
        <div className="w-full">
          {currentView === 'dashboard' && <EmergencyDashboard />}
          {currentView === 'users' && hasPermission('users.view') && (
            <UserManagement onBack={() => setCurrentView('dashboard')} />
          )}
          {currentView === 'audit' && hasPermission('system.audit') && (
            <AuditLogs onBack={() => setCurrentView('dashboard')} />
          )}
        </div>
      </main>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <UserProvider>
        <AppContent />
      </UserProvider>
    </ThemeProvider>
  );
};

export default App;
