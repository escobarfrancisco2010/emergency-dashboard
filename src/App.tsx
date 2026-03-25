import React, { useState, useEffect } from 'react';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { UserProvider, useUser } from './contexts/UserContext';
import Sidebar, { SidebarItem } from './components/Sidebar';
import EmergencyDashboard from './components/EmergencyDashboard';
import UserManagement from './components/UserManagement';
import AuditLogs from './components/AuditLogs';
import NotificationBell from './components/NotificationBell';
import Login from './components/Login';
import { NotificationProvider, useNotifications } from './contexts/NotificationContext';
import { ToastContainer } from './components/Toast';
import './App.css';

const PowerOff = ({ isDarkMode }: { isDarkMode: boolean }) => (
  <svg className={`w-5 h-5 ${isDarkMode ? 'text-red-400' : 'text-red-600'} transition-colors`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  </svg>
);
const Moon = () => <span className="text-xl">🌙</span>;
const Sun = () => <span className="text-xl">☀️</span>;
const MenuIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const AppContent: React.FC = () => {
  const { isDarkMode, toggleTheme } = useTheme();
  const { currentUser, logout, hasPermission } = useUser();
  const { focusedEmergencyId } = useNotifications();

  // Unified view state
  const [currentView, setCurrentView] = useState<SidebarItem>('live');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Mobile state

  // Auto-switch to live view when an emergency is focused
  useEffect(() => {
    if (focusedEmergencyId) {
      setCurrentView('live');
    }
  }, [focusedEmergencyId]);

  if (!currentUser) {
    return <Login />;
  }

  // Determine what to render based on currentView
  const renderContent = () => {
    switch (currentView) {
      case 'users':
        return hasPermission('users.view') ? <UserManagement onBack={() => setCurrentView('live')} /> : <div>Acceso denegado</div>;
      case 'audit':
        return hasPermission('system.audit') ? <AuditLogs onBack={() => setCurrentView('live')} /> : <div>Acceso denegado</div>;
      case 'live':
      case 'map':
      case 'analytics':
      case 'history':
        // Let EmergencyDashboard handle the specific sub-views
        return <EmergencyDashboard viewMode={currentView} setViewMode={(v) => setCurrentView(v as SidebarItem)} />;
      default:
        return <EmergencyDashboard viewMode="live" setViewMode={(v) => setCurrentView(v as SidebarItem)} />;
    }
  };

  return (
    <div className={`flex h-screen overflow-hidden font-montserrat transition-colors duration-500 relative ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-slate-50 text-slate-900'}`}>

      {/* Dynamic App Background (Visible through Glass) */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className={`absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full opacity-20 blur-[120px] animate-pulse ${isDarkMode ? 'bg-blue-600/30' : 'bg-blue-400/20'}`}></div>
        <div className={`absolute bottom-[-5%] right-[-5%] w-[40%] h-[40%] rounded-full opacity-10 blur-[100px] animate-blob animation-delay-2000 ${isDarkMode ? 'bg-purple-600/20' : 'bg-purple-400/10'}`}></div>
        {/* Subtle Grid Pattern */}
        <div className="absolute inset-0 opacity-[0.02] bg-[url('https://www.transparenttextures.com/patterns/carbon-fibre.png')]"></div>
      </div>


      {/* Sidebar Integrado */}
      <Sidebar
        currentView={currentView}
        onNavigate={setCurrentView}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative z-10">

        {/* Header Superior Glassmorphism */}
        <header className={`sticky top-0 z-[1000] px-4 sm:px-6 h-20 sm:h-16 flex items-center justify-between border-b transition-all duration-300
          ${isDarkMode ? 'bg-white/[0.01] border-white/5' : 'bg-white/20 border-slate-200/50'} backdrop-blur-3xl shadow-xl shadow-black/5`}>

          <div className="flex items-center gap-3">
            {/* Hamburger (Mobile Only) */}
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-500/10 transition-colors"
            >
              <MenuIcon />
            </button>

            {/* Title / Breadcrumb (Desktop) */}
            <div className="hidden sm:block">
              <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                Command Center
              </h1>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            {/* Identificación de Usuario en Header */}
            <div className={`flex items-center gap-1.5 sm:gap-2 px-1.5 py-0.5 sm:px-3 sm:py-1.5 rounded-xl border transition-all duration-300 ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
              <div className={`w-5 h-5 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-[9px] sm:text-xs font-bold shadow-sm shrink-0 ${isDarkMode ? 'bg-blue-500/20 text-blue-400' : 'bg-blue-600 text-white'}`}>
                {currentUser?.firstName?.charAt(0) || 'U'}
              </div>
              <div className="flex flex-col leading-none min-w-0">
                <span className={`text-[8px] sm:text-[10px] font-black uppercase tracking-wider truncate max-w-[40px] sm:max-w-[100px] ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`}>
                  {currentUser?.firstName}
                </span>
                <span className="text-[6px] sm:text-[8px] text-blue-500 font-bold uppercase tracking-tighter opacity-80">
                  Online
                </span>
              </div>
            </div>

            <NotificationBell />

            <div className="w-px h-6 bg-slate-500/20"></div>

            <button
              onClick={toggleTheme}
              className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'hover:bg-gray-800 text-yellow-400' : 'hover:bg-slate-100 text-slate-600'}`}
              title="Cambiar tema"
            >
              {isDarkMode ? <Sun /> : <Moon />}
            </button>

            <div className="w-px h-6 bg-slate-500/20"></div>

            <button
              onClick={logout}
              className={`p-2 rounded-lg transition-colors ${isDarkMode ? 'text-red-500 hover:bg-red-500/10' : 'text-red-600 hover:bg-red-50'}`}
              title="Cerrar sesión"
            >
              <PowerOff isDarkMode={isDarkMode} />
            </button>
          </div>
        </header>

        {/* Contenido Dinámico de la Página con Scroll */}
        <main className="flex-1 relative flex flex-col w-full h-full overflow-hidden">
          <div className={`flex-1 relative overflow-y-auto overflow-x-hidden ${currentView === 'live' ? 'p-0' : 'p-4 sm:p-6 lg:p-8'} custom-scrollbar`}>
            <div className={`${currentView === 'live' ? 'absolute inset-0 flex flex-col' : 'flex-1 flex flex-col max-w-7xl mx-auto w-full min-h-full'}`}>
              {renderContent()}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  return (
    <ThemeProvider>
      <UserProvider>
        <NotificationProvider>
          <AppContent />
          <ToastContainer />
        </NotificationProvider>
      </UserProvider>
    </ThemeProvider>
  );
};

export default App;

