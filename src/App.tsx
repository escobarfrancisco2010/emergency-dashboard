import React, { useState, useEffect } from 'react';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import EmergencyDashboard from './components/EmergencyDashboard';
import NotificationBell from './components/NotificationBell';
import ConnectionStatus from './components/ConnectionStatus';
import Login from './components/Login';
import './App.css';

// Iconos simulados (en un proyecto real usarías lucide-react)
const PowerOff = () => <span className="text-white text-xl">⏻</span>;
const Moon = () => <span className="text-xl">🌙</span>;
const Sun = () => <span className="text-xl">☀️</span>;

const AppContent: React.FC = () => {
  const { isDarkMode, toggleTheme } = useTheme();
  
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [user, setUser] = useState<{ username: string; role: string } | null>(null);

  // Verificar si ya hay una sesión activa al cargar la app
  useEffect(() => {
    const savedUser = localStorage.getItem('emergency_user');
    if (savedUser) {
      try {
        const userData = JSON.parse(savedUser);
        setUser(userData);
        setIsAuthenticated(true);
      } catch (error) {
        localStorage.removeItem('emergency_user');
      }
    }
  }, []);

  const handleLogin = async (username: string, password: string) => {
    setIsLoading(true);
    
    // Simular delay de autenticación
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Limpiar espacios en blanco y convertir a minúsculas para evitar problemas
    const cleanUsername = username.trim().toLowerCase();
    const cleanPassword = password.trim();
    
    // Credenciales hardcodeadas para demo
    if (cleanUsername === 'admin' && cleanPassword === 'admin123') {
      const userData = { username: cleanUsername, role: 'admin' };
      setUser(userData);
      setIsAuthenticated(true);
      localStorage.setItem('emergency_user', JSON.stringify(userData));
    } else {
      // Mostrar error más específico
      const errorMessage = `Credenciales incorrectas. 
      
Credenciales válidas:
Usuario: admin
Contraseña: admin123

Verifica que no haya espacios extra y que estés usando exactamente estas credenciales.`;
      
      alert(errorMessage);
    }
    
    setIsLoading(false);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setUser(null);
    localStorage.removeItem('emergency_user');
  };

  // Mostrar login si no está autenticado
  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} isLoading={isLoading} />;
  }

  // Mostrar dashboard si está autenticado
  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-gray-900' : 'bg-gradient-to-br from-slate-900 via-gray-900 to-black'} font-montserrat`}>
      {/* Header Principal */}
      <header className={`fixed top-0 left-0 right-0 z-50 ${isDarkMode ? 'bg-gray-800' : 'bg-white/5'} backdrop-blur-sm border-b ${isDarkMode ? 'border-gray-700' : 'border-white/10'}`}>
        <div className="max-w-full mx-auto px-6 py-5">
          <div className="flex justify-between items-center">
            {/* Título y Subtítulo */}
            <div className="flex-shrink-0">
              <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 via-pink-400 to-fuchsia-500 bg-clip-text text-transparent mb-1 break-words">
                Sistema de Emergencias
              </h1>
              <p className={`${isDarkMode ? 'text-gray-300' : 'text-slate-400'} font-medium`}>Panel de Control en Tiempo Real</p>
            </div>
            
            {/* Controles del Header */}
            <div className="flex items-center space-x-6">
              {/* Estado de Conexión */}
              <ConnectionStatus />
              
              {/* Grupo de controles de usuario */}
              <div className="flex items-center space-x-3">
                {/* Campanita de Notificaciones */}
                <NotificationBell />
                
                {/* Botón de Tema */}
                <button
                  onClick={toggleTheme}
                  className={`p-2.5 rounded-xl ${isDarkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white/10 hover:bg-white/20'} transition-colors`}
                  title={isDarkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                >
                  {isDarkMode ? <Sun /> : <Moon />}
                </button>
                
                {/* Información del Usuario */}
                <div className="flex items-center justify-center space-x-3 bg-blue-500/20 px-4 py-2 rounded-xl border border-blue-500/30">
                  <div className="w-6 h-6 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold text-xs">
                    {user?.username.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-blue-300 text-sm font-medium">{user?.username}</span>
                </div>
                
                {/* Botón de Cerrar Sesión */}
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center space-x-2 bg-red-500/20 px-4 py-2 rounded-xl border border-red-500/30 hover:bg-red-500/30 transition-colors"
                  title="Cerrar sesión"
                >
                  <PowerOff />
                  <span className="text-red-300 text-sm font-medium">Salir</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Contenido Principal */}
      <main className="max-w-full mx-auto px-6 py-8 pt-32">
        <div className="w-full">
          {/* Panel Principal - Ancho Completo */}
          <EmergencyDashboard />
        </div>
      </main>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};

export default App;
