import React, { useState, useEffect } from 'react';
import { useUser } from '../contexts/UserContext';
import { useTheme } from '../contexts/ThemeContext';
import ConnectionStatus from './ConnectionStatus';

export type SidebarItem = 'live' | 'map' | 'analytics' | 'history' | 'users' | 'audit';

interface SidebarProps {
    currentView: SidebarItem;
    onNavigate: (view: SidebarItem) => void;
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, isOpen, setIsOpen }) => {
    const { currentUser, logout, hasPermission, changePassword, isLoading } = useUser();
    const { isDarkMode } = useTheme();
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [passwords, setPasswords] = useState({ current: '', next: '', confirm: '' });
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);

    // Publica el ancho del sidebar como CSS var para que el modal pueda respetarlo
    useEffect(() => {
        const updateSidebarWidth = () => {
            const w = isCollapsed ? '80px' : '256px';
            document.documentElement.style.setProperty('--sidebar-w', w);
        };
        updateSidebarWidth();
        // En mobile el sidebar no ocupa espacio fijo
        const handleResize = () => {
            if (window.innerWidth < 1024) {
                document.documentElement.style.setProperty('--sidebar-w', '0px');
            } else {
                document.documentElement.style.setProperty('--sidebar-w', isCollapsed ? '80px' : '256px');
            }
        };
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [isCollapsed]);

    const navItems = [
        { id: 'live', label: 'Monitor en Vivo', icon: '📡', permission: 'dashboard.view' },
        { id: 'analytics', label: 'Analíticas', icon: '📊', permission: 'dashboard.view' },
        { id: 'history', label: 'Historial', icon: '📋', permission: 'dashboard.view' },
        { id: 'users', label: 'Usuarios', icon: '👥', permission: 'users.view' },
        { id: 'audit', label: 'Auditoría', icon: '🔍', permission: 'system.audit' },
    ];

    const toggleCollapse = () => {
        setIsCollapsed(!isCollapsed);
    };

    const allowedItems = navItems.filter((item) => {
        // Para simplificar, asumiremos que todos pueden ver el dashboard base.
        // Solo validamos estrictamente users.view y system.audit.
        if (item.permission === 'users.view') return hasPermission('users.view');
        if (item.permission === 'system.audit') return hasPermission('system.audit');
        return true;
    });

    return (
        <>
            {/* Mobile Backdrop */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Sidebar Container */}
            <aside
                className={`fixed lg:sticky top-0 left-0 h-screen z-[1100] flex flex-col transition-all duration-300 ease-in-out border-r shrink-0 backdrop-blur-3xl
          ${isDarkMode ? 'bg-white/[0.01] border-white/5 shadow-black/20' : 'bg-white/40 border-slate-200/50 shadow-slate-200/40'}
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          ${isCollapsed ? 'w-20 lg:w-20' : 'w-20 lg:w-64'}
          shadow-2xl lg:shadow-none
        `}
            >
                {/* Logo / Header Sidebar */}
                <div className={`flex items-center h-16 border-b transition-all duration-300 ${isDarkMode ? 'border-white/5' : 'border-slate-200/50'} shrink-0 justify-center px-0 lg:${isCollapsed ? 'justify-center px-0' : 'justify-between px-4'}`}>
                    <div className="flex items-center gap-2 overflow-hidden min-w-0">
                        {/* Logo - Siempre visible, escala según colapso */}
                        <div className={`flex items-center justify-center shrink-0 transition-all duration-300 ${isCollapsed ? 'w-12 h-12' : 'w-8 h-8 lg:w-8 lg:h-8'} ${!isCollapsed ? 'w-12 h-12 lg:w-8 lg:h-8' : ''}`}>
                            <img
                                src="/assets/logo_v3.PNG"
                                alt="Logo"
                                className="w-full h-full object-contain"
                            />
                        </div>

                        {/* Título - Solo visible si no está colapsado y es desktop */}
                        {!isCollapsed && (
                            <div className="hidden lg:flex flex-col min-w-0 overflow-hidden leading-tight animate-fade-in">
                                <span className={`text-[10px] font-black uppercase tracking-tighter whitespace-nowrap ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                                    Emergency Response
                                </span>
                                <span className={`text-xs font-black uppercase tracking-widest whitespace-nowrap truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    System
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Botón de contraer (solo visible lg) */}
                    {!isCollapsed && (
                        <button
                            onClick={toggleCollapse}
                            className="hidden lg:flex items-center justify-center p-2 rounded-lg hover:bg-slate-500/10 text-slate-400 transition-colors shrink-0"
                            title="Contraer menú"
                        >
                            «
                        </button>
                    )}

                    {/* Botón expandir (visible solo cuando está colapsado en LG) */}
                    {isCollapsed && (
                        <button
                            onClick={toggleCollapse}
                            className="hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-blue-600 text-white rounded-full items-center justify-center shadow-lg hover:bg-blue-700 transition-all z-50 text-[10px]"
                            title="Expandir menú"
                        >
                            »
                        </button>
                    )}
                </div>

                {/* Navigation Items */}
                <div className="flex-1 overflow-y-auto py-4 space-y-1 px-3 custom-scrollbar">
                    {allowedItems.map((item) => {
                        const isActive = currentView === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => {
                                    onNavigate(item.id as SidebarItem);
                                    // En mobile, cierra el menú al hacer clic
                                    if (window.innerWidth < 1024) {
                                        setIsOpen(false);
                                    }
                                }}
                                className={`
                  w-full flex items-center p-3 rounded-xl transition-all duration-200 group
                  ${isActive
                                        ? (isDarkMode
                                            ? 'bg-blue-500/20 text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.2)] ring-1 ring-blue-500/50'
                                            : 'bg-blue-600 text-white shadow-lg shadow-blue-500/30')
                                        : isDarkMode
                                            ? 'text-slate-400 hover:bg-white/5 hover:text-white'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                    }
                `}
                                title={isCollapsed ? item.label : undefined}
                            >
                                <span className={`text-xl flex-shrink-0 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${isCollapsed ? 'w-full' : 'w-6 mr-3'}`}>
                                    {item.icon}
                                </span>

                                <span className={`font-medium whitespace-nowrap overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 hidden lg:block lg:w-0' : 'hidden lg:block w-auto opacity-100'
                                    }`}>
                                    {item.label}
                                </span>

                                {/* Tooltip on hover for collapsed state */}
                                {isCollapsed && (
                                    <div className="hidden lg:group-hover:block absolute left-full ml-4 px-3 py-2 bg-slate-900/80 backdrop-blur-xl text-white text-sm rounded-lg shadow-xl border border-white/10 whitespace-nowrap z-[999999]">
                                        {item.label}
                                    </div>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Footer Sidebar (User / Connection) */}
                <div className={`mt-auto border-t shrink-0 p-3 relative group
                    ${isDarkMode ? 'border-white/5' : 'border-slate-200/50'}
                `}>
                    {/* User Profile Button */}
                    <button className="w-full flex items-center p-2 rounded-xl transition-all duration-200 hover:bg-slate-500/10">
                        <div className="w-9 h-9 flex-shrink-0 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-sm shadow-inner">
                            {currentUser?.avatar || currentUser?.firstName?.[0] || 'U'}
                        </div>
                        <div className={`ml-3 text-left overflow-hidden transition-all duration-300 hidden lg:block ${isCollapsed ? 'w-0 opacity-0' : 'w-full opacity-100'}`}>
                            <div className={`text-sm font-semibold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {currentUser?.firstName} {currentUser?.lastName}
                            </div>
                            <div className="text-[10px] text-blue-500 font-medium uppercase tracking-wider truncate">
                                Mi Perfil
                            </div>
                        </div>
                    </button>

                    {/* Desktop/Mobile Hover Tooltip/Popup */}
                    <div className={`
                        absolute bottom-full left-3 mb-3 w-[260px] p-4 rounded-xl shadow-2xl border z-[999999]
                        transition-all duration-300 opacity-0 invisible group-hover:opacity-100 group-hover:visible backdrop-blur-3xl animate-fade-in
                        ${isDarkMode ? 'bg-slate-900/60 border-white/10' : 'bg-white/80 border-slate-200'}
                        ${isCollapsed ? 'lg:left-full lg:mb-0 lg:ml-4 lg:-bottom-2 lg:w-max lg:min-w-[200px]' : ''}
                    `}>
                        {/* User Info */}
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-10 h-10 flex-shrink-0 rounded-full bg-blue-500 text-white flex items-center justify-center font-bold text-lg shadow-inner">
                                {currentUser?.avatar || currentUser?.firstName?.[0] || 'U'}
                            </div>
                            <div className="overflow-hidden">
                                <div className={`text-sm font-semibold break-words whitespace-normal ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    {currentUser?.firstName} {currentUser?.lastName}
                                </div>
                                <div className="text-xs text-blue-500 font-medium uppercase tracking-wider break-words whitespace-normal mt-0.5">
                                    {currentUser?.role}
                                </div>
                            </div>
                        </div>

                        {/* Connection Status */}
                        <div className="mb-4">
                            <div className={`text-xs mb-2 font-medium ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                                Estado del Sistema
                            </div>
                            <ConnectionStatus />
                        </div>

                        {/* User Actions */}
                        <div className="space-y-2 mb-4">
                            <button
                                onClick={() => {
                                    setShowPasswordModal(true);
                                    setError(null);
                                    setSuccess(false);
                                    setPasswords({ current: '', next: '', confirm: '' });
                                }}
                                className={`w-full flex items-center justify-center space-x-2 px-4 py-2 rounded-lg transition-colors border ${isDarkMode
                                        ? 'bg-white/5 border-white/10 hover:bg-white/10 text-slate-300'
                                        : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-700'
                                    }`}
                            >
                                <span className="text-lg">🔐</span>
                                <span className="font-medium text-sm">Cambiar Contraseña</span>
                            </button>

                            <button
                                onClick={logout}
                                className="w-full flex items-center justify-center space-x-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 px-4 py-2 rounded-lg transition-colors border border-red-500/20"
                            >
                                <span className="text-xl">⏻</span>
                                <span className="font-medium text-sm">Cerrar Sesión</span>
                            </button>
                        </div>
                    </div>
                </div>
            </aside>

            {/* Modal de Cambio de Contraseña Personal */}
            {showPasswordModal && (
                <div className="fixed inset-0 z-[2000] flex items-center justify-center p-4">
                    <div
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                        onClick={() => !isLoading && setShowPasswordModal(false)}
                    ></div>
                    <div className={`relative w-full max-w-sm backdrop-blur-3xl rounded-[2rem] p-8 border shadow-2xl animate-modal-enter ${isDarkMode ? 'bg-slate-900/90 border-white/10 text-white' : 'bg-white/90 border-slate-200 text-slate-900'}`}>
                        <div className="flex items-center space-x-3 mb-6">
                            <div className="p-3 rounded-2xl bg-blue-500/20 text-blue-500 font-bold text-xl">
                                🔐
                            </div>
                            <div>
                                <h2 className="text-xl font-bold">Cambiar Contraseña</h2>
                                <p className="text-sm opacity-60">Actualiza tu clave de acceso</p>
                            </div>
                        </div>

                        {success ? (
                            <div className="text-center py-4">
                                <div className="text-4xl mb-4">✅</div>
                                <p className="text-green-500 font-bold mb-6">¡Contraseña actualizada!</p>
                                <button
                                    onClick={() => setShowPasswordModal(false)}
                                    className="w-full px-6 py-3 rounded-xl font-semibold bg-blue-600 text-white"
                                >
                                    Entendido
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider opacity-50 mb-1 ml-1">Contraseña Actual</label>
                                    <input
                                        type="password"
                                        value={passwords.current}
                                        onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                                        className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}
                                        placeholder="••••••••"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider opacity-50 mb-1 ml-1">Nueva Contraseña</label>
                                    <input
                                        type="password"
                                        value={passwords.next}
                                        onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
                                        className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}
                                        placeholder="Mínimo 6 caracteres"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold uppercase tracking-wider opacity-50 mb-1 ml-1">Confirmar Nueva</label>
                                    <input
                                        type="password"
                                        value={passwords.confirm}
                                        onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
                                        className={`w-full px-4 py-2.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}
                                        placeholder="••••••••"
                                    />
                                </div>

                                {error && (
                                    <p className="text-xs text-red-500 font-medium px-1 flex items-center space-x-1">
                                        <span>⚠️</span>
                                        <span>{error}</span>
                                    </p>
                                )}

                                <div className="flex space-x-3 pt-4">
                                    <button
                                        onClick={() => setShowPasswordModal(false)}
                                        disabled={isLoading}
                                        className={`flex-1 px-4 py-3 rounded-xl font-semibold transition-all ${isDarkMode ? 'bg-white/5 hover:bg-white/10 border-white/10' : 'bg-slate-100 hover:bg-slate-200 border-slate-200'}`}
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        onClick={async () => {
                                            if (!passwords.current || !passwords.next) {
                                                setError('Completa todos los campos');
                                                return;
                                            }
                                            if (passwords.next.length < 6) {
                                                setError('La nueva contraseña debe tener al menos 6 caracteres');
                                                return;
                                            }
                                            if (passwords.next !== passwords.confirm) {
                                                setError('Las nuevas contraseñas no coinciden');
                                                return;
                                            }
                                            
                                            setError(null);
                                            try {
                                                await changePassword(passwords.current, passwords.next);
                                                setSuccess(true);
                                            } catch (err: any) {
                                                setError(err.message || 'Error al cambiar contraseña');
                                            }
                                        }}
                                        disabled={isLoading}
                                        className={`flex-[1.5] px-4 py-3 rounded-xl font-semibold bg-blue-600 text-white shadow-lg shadow-blue-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center`}
                                    >
                                        {isLoading ? (
                                            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                        ) : (
                                            'Actualizar'
                                        )}
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export default Sidebar;
