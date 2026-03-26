import React, { useState, useEffect, useRef } from 'react';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { UserProvider, useUser } from './contexts/UserContext';
import Sidebar, { SidebarItem } from './components/Sidebar';
import EmergencyDashboard from './components/EmergencyDashboard';
import UserManagement from './components/UserManagement';
import AuditLogs from './components/AuditLogs';
import NotificationBell from './components/NotificationBell';
import Login from './components/Login';
import NotFound from './components/NotFound';
import { NotificationProvider, useNotifications } from './contexts/NotificationContext';
import { ToastContainer } from './components/Toast';
import './App.css';

const PowerOff = () => (
  <svg className="w-5 h-5 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
  </svg>
);
const Moon = () => (
  <svg className="w-5 h-5 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
  </svg>
);
const Sun = () => (
  <svg className="w-5 h-5 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.364 17.364l-.707.707M6.364 6.364l.707.707m12.728 12.728l.707.707M12 8a4 4 0 100 8 4 4 0 000-8z" />
  </svg>
);
const MenuIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
  </svg>
);

const UserHeaderMenu: React.FC<{
  currentUser: any;
  isDarkMode: boolean;
  toggleTheme: () => void;
  onLogout: () => void;
}> = ({ currentUser, isDarkMode, toggleTheme, onLogout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { unreadCount, setIsHistoryOpen, setActiveTab } = useNotifications();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const initials = currentUser?.firstName?.charAt(0)?.toUpperCase() || 'O';

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative group flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full border transition-all duration-300 active:scale-95 ${
          isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10 shadow-black/20' : 'bg-white border-slate-200 hover:bg-slate-50 shadow-sm'
        }`}
      >
        <span className={`text-xs sm:text-sm font-black tracking-tighter ${isDarkMode ? 'text-white' : 'text-slate-800'}`}>
          {initials}
        </span>
        
        {/* Notification Badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 w-4 sm:h-5 sm:w-5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className={`relative inline-flex rounded-full h-4 w-4 sm:h-5 sm:w-5 bg-red-500 text-[8px] sm:text-[9px] items-center justify-center font-black text-white ${isDarkMode ? 'border-2 border-[#020617]' : 'border-none'}`}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          </span>
        )}

        {/* Online Indicator */}
        <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm ${isDarkMode ? 'border-2 border-[#020617]' : 'border-none'}`}></span>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className={`absolute right-0 mt-3 w-64 p-3 rounded-2xl border backdrop-blur-xl shadow-2xl z-[2000] animate-in fade-in zoom-in duration-200 ${
          isDarkMode ? 'bg-[#020617]/98 border-white/10' : 'bg-white/95 border-slate-200'
        }`}>
          {/* User Info */}
          <div className="flex items-center space-x-3 p-2 mb-2 border-b border-inherit">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black ${isDarkMode ? 'bg-white/5 text-white' : 'bg-slate-100 text-slate-800'}`}>
              {initials}
            </div>
            <div className="flex flex-col min-w-0">
              <span className={`text-xs font-black uppercase tracking-widest truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                {currentUser?.firstName} {currentUser?.lastName}
              </span>
              <span className="text-[10px] font-bold opacity-40 uppercase tracking-tighter truncate">
                {currentUser?.role || 'Operador'}
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => {
                setActiveTab('alerts');
                setIsHistoryOpen(true);
                setIsOpen(false);
              }}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all ${isDarkMode ? 'hover:bg-white/5 text-slate-300' : 'hover:bg-slate-50 text-slate-600'}`}
            >
              <div className="flex items-center space-x-3">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                <span className="text-[11px] font-black uppercase tracking-widest">Notificaciones</span>
              </div>
              {unreadCount > 0 && <span className="bg-red-500 text-white text-[8px] font-black px-1.5 py-0.5 rounded-full">{unreadCount}</span>}
            </button>

            <button
              onClick={() => {
                setActiveTab('settings');
                setIsHistoryOpen(true);
                setIsOpen(false);
              }}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all ${isDarkMode ? 'hover:bg-white/5 text-slate-300' : 'hover:bg-slate-50 text-slate-600'}`}
            >
              <div className="flex items-center space-x-3">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                <span className="text-[11px] font-black uppercase tracking-widest">Ajustes</span>
              </div>
            </button>

            <button
              onClick={toggleTheme}
              className={`w-full flex items-center justify-between p-2.5 rounded-xl transition-all ${isDarkMode ? 'hover:bg-white/5 text-slate-300' : 'hover:bg-slate-50 text-slate-600'}`}
            >
              <div className="flex items-center space-x-3">
                {isDarkMode ? 
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" /></svg> :
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" /></svg>
                }
                <span className="text-[11px] font-black uppercase tracking-widest">{isDarkMode ? 'Modo Claro' : 'Modo Oscuro'}</span>
              </div>
            </button>

            <div className="h-px bg-inherit my-1 opacity-20" />

            <button
              onClick={onLogout}
              className={`w-full flex items-center space-x-3 p-2.5 rounded-xl transition-all text-red-500 ${isDarkMode ? 'hover:bg-red-500/10' : 'hover:bg-red-50'}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
              <span className="text-[11px] font-black uppercase tracking-widest">Cerrar Sesión</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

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

  const handleLogout = React.useCallback(async () => {
    try {
      await logout();
    } catch (err) {
      console.error('Error logging out:', err);
    }
  }, [logout]);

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
        return <NotFound onReturn={() => setCurrentView('live')} />;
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
              <h1 className={`text-lg font-black uppercase tracking-[0.3em] transition-colors ${
                isDarkMode ? 'text-white/90' : 'text-slate-900'
              }`}>
                Command Center
              </h1>
            </div>
          </div>

          {/* Right Header Controls */}
          <div className="flex items-center space-x-2 sm:space-x-4">
            {/* Menú de Usuario Unificado */}
            <UserHeaderMenu 
              currentUser={currentUser} 
              isDarkMode={isDarkMode} 
              toggleTheme={toggleTheme} 
              onLogout={handleLogout} 
            />
          </div>
        </header>

      {/* El NotificationBell se mantiene para proveer el Portal del historial */}
      <NotificationBell hideTrigger={true} />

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

