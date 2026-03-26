import React, { useState, useEffect } from 'react';
import { useUser } from '../contexts/UserContext';
import { useTheme } from '../contexts/ThemeContext';
import { useEmergencyStore } from '../stores/useEmergencyStore';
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
    
    // Import global state
    const isTacticalFeedExpanded = useEmergencyStore(state => state.isTacticalFeedExpanded);
    const setIsTacticalFeedExpanded = useEmergencyStore(state => state.setIsTacticalFeedExpanded);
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
        { 
            id: 'live', 
            label: 'Monitor en Vivo', 
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                </svg>
            ), 
            permission: 'dashboard.view' 
        },
        { 
            id: 'analytics', 
            label: 'Analíticas', 
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
            ), 
            permission: 'dashboard.view' 
        },
        { 
            id: 'history', 
            label: 'Historial', 
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
            ), 
            permission: 'dashboard.view' 
        },
        { 
            id: 'users', 
            label: 'Usuarios', 
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
            ), 
            permission: 'users.view' 
        },
        { 
            id: 'audit', 
            label: 'Auditoría', 
            icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
            ), 
            permission: 'system.audit' 
        },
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
          ${isCollapsed ? 'w-20' : 'w-72 lg:w-64'}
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
 
                {/* Perfil de Usuario (TOP - Solo visible en Mobile/Tablet) */}
                <div className={`lg:hidden border-b shrink-0 p-3 relative group
                    ${isDarkMode ? 'border-white/5' : 'border-slate-200/50'}
                `}>
                    {/* User Profile Button */}
                    <button className="w-full flex items-center p-2 rounded-xl transition-all duration-200 hover:bg-slate-500/10 group/profile">
                        <div className={`w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center transition-transform duration-300 group-hover/profile:scale-110 shadow-sm ${isDarkMode ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-900'}`}>
                            <svg className="w-4 h-4 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                        </div>
                        <div className={`ml-3 text-left overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 hidden' : 'block w-full opacity-100'}`}>
                            <div className={`text-sm font-semibold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {currentUser?.firstName} {currentUser?.lastName}
                            </div>
                            <div className="text-[10px] text-blue-500 font-medium uppercase tracking-wider truncate">
                                Mi Perfil
                            </div>
                        </div>
                    </button>
 
                    {/* Hover Tooltip/Popup - Posicionado Abajo para la versión de arriba */}
                    <div className={`
                        absolute top-[calc(100%+4px)] left-[10px] right-[10px] w-[calc(100%-20px)] p-4 rounded-2xl shadow-2xl border z-[999999]
                        transition-all duration-300 opacity-0 invisible group-hover:opacity-100 group-hover:visible animate-fade-in
                        ${isDarkMode ? 'bg-slate-950 border-white/10 shadow-black' : 'bg-white border-slate-200 shadow-slate-200/60'}
                        ${isCollapsed ? 'lg:left-[72px] lg:top-0 lg:ml-0 lg:w-[240px]' : ''}
                    `}>
                        {/* User Info */}
                        <div className="flex items-center gap-3 mb-5 border-b pb-4 border-white/5">
                            <div className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center shadow-sm ${isDarkMode ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-900'}`}>
                                <svg className="w-5 h-5 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                            </div>
                            <div className="overflow-hidden">
                                <div className={`text-sm font-black truncate tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    {currentUser?.firstName} {currentUser?.lastName}
                                </div>
                                <div className="text-[10px] text-blue-500 font-black uppercase tracking-[0.2em] truncate mt-0.5 opacity-80">
                                    {currentUser?.role}
                                </div>
                            </div>
                        </div>
 
                        {/* Connection Status - Compact */}
                        <div className="mb-5 px-1">
                            <ConnectionStatus />
                        </div>
 
                        {/* User Actions */}
                        <div className="space-y-2">
                            <button
                                onClick={() => {
                                    setShowPasswordModal(true);
                                    setError(null);
                                    setSuccess(false);
                                    setPasswords({ current: '', next: '', confirm: '' });
                                }}
                                className={`w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl transition-all border ${isDarkMode
                                        ? 'bg-white/5 border-white/5 hover:bg-white/10 text-slate-300'
                                        : 'bg-slate-50 border-slate-100 hover:bg-slate-100 text-slate-700'
                                    } group/btn active:scale-95`}
                            >
                                <svg className="w-3.5 h-3.5 opacity-50 group-hover/btn:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                                <span className="font-black text-[9px] uppercase tracking-[0.2em]">Seguridad</span>
                            </button>
 
                            <button
                                onClick={logout}
                                className="w-full flex items-center justify-center space-x-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 px-4 py-2.5 rounded-xl transition-all border border-red-500/20 active:scale-95"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                                <span className="font-black text-[9px] uppercase tracking-[0.2em]">Cerrar Sesión</span>
                            </button>
                        </div>
                    </div>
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

                                <span className={`font-medium whitespace-nowrap overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 hidden' : 'block w-auto opacity-100'
                                    }`}>
                                    {item.label}
                                </span>

                                {/* Tooltip on hover for collapsed state */}
                                {isCollapsed && (
                                    <div className={`hidden lg:group-hover:block absolute left-full ml-4 px-4 py-2 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-xl shadow-2xl border whitespace-nowrap z-[999999] animate-fade-in
                                        ${isDarkMode ? 'bg-slate-900/98 border-white/10 shadow-black' : 'bg-slate-900 border-slate-800 shadow-slate-900/40'}
                                    `}>
                                        {item.label}
                                    </div>
                                )}
                            </button>
                        );
                    })}

                    {/* Separador y Tactical Feed */}
                    {hasPermission('dashboard.view') && (
                        <div className="pt-2 mt-2 border-t border-slate-200/50 dark:border-white/5">
                            <button
                                onClick={() => {
                                    setIsTacticalFeedExpanded(!isTacticalFeedExpanded);
                                    if (currentView !== 'live') onNavigate('live');
                                    if (window.innerWidth < 1024) setIsOpen(false);
                                }}
                                className={`
                                    w-full flex items-center p-3 rounded-xl transition-all duration-200 group relative overflow-hidden
                                    ${isTacticalFeedExpanded && currentView === 'live'
                                        ? (isDarkMode
                                            ? 'bg-blue-500/20 text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.2)] ring-1 ring-blue-500/50'
                                            : 'bg-blue-600 text-white shadow-lg shadow-blue-500/30')
                                        : isDarkMode
                                            ? 'text-slate-400 hover:bg-white/5 hover:text-white'
                                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                    }
                                `}
                                title={isCollapsed ? 'Tactical Feed' : undefined}
                            >
                                <span className={`text-xl flex-shrink-0 flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${isCollapsed ? 'w-full' : 'w-6 mr-3'} ${isTacticalFeedExpanded && currentView === 'live' ? '' : (isDarkMode ? 'group-hover:text-blue-400' : 'group-hover:text-blue-600')}`}>
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h7" />
                                    </svg>
                                </span>

                                <span className={`font-black uppercase tracking-wider text-[11px] whitespace-nowrap overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 hidden' : 'block w-auto opacity-100'}`}>
                                    Tactical Feed
                                </span>

                                {isCollapsed && (
                                    <div className={`hidden lg:group-hover:block absolute left-full ml-4 px-4 py-2 text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-xl shadow-2xl border whitespace-nowrap z-[999999] animate-fade-in
                                        ${isDarkMode ? 'bg-slate-900/98 border-white/10 shadow-black' : 'bg-slate-900 border-slate-800 shadow-slate-900/40'}
                                    `}>
                                        Tactical Feed
                                    </div>
                                )}
                                
                                {/* Indicador animado pulsante si está activo */}
                                {(isTacticalFeedExpanded && currentView === 'live') && (
                                    <span className={`absolute right-3 w-2 h-2 rounded-full hidden lg:block ${isCollapsed ? 'hidden' : ''} ${isDarkMode ? 'bg-blue-400' : 'bg-white'}`}>
                                        <span className="absolute inset-0 rounded-full bg-inherit animate-ping opacity-75"></span>
                                    </span>
                                )}
                            </button>
                        </div>
                    )}
                </div>

                {/* Footer Sidebar (User / Connection) - Solo visible en Desktop */}
                <div className={`hidden lg:block mt-auto border-t shrink-0 p-3 relative group
                    ${isDarkMode ? 'border-white/5' : 'border-slate-200/50'}
                `}>
                    {/* User Profile Button */}
                    <button className="w-full flex items-center p-2 rounded-xl transition-all duration-200 hover:bg-slate-500/10 group/profile">
                        <div className={`w-9 h-9 flex-shrink-0 rounded-full flex items-center justify-center transition-transform duration-300 group-hover/profile:scale-110 shadow-sm ${isDarkMode ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-900'}`}>
                            <svg className="w-4 h-4 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                            </svg>
                        </div>
                        <div className={`ml-3 text-left overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 hidden' : 'block w-full opacity-100'}`}>
                            <div className={`text-sm font-semibold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                {currentUser?.firstName} {currentUser?.lastName}
                            </div>
                            <div className="text-[10px] text-blue-500 font-medium uppercase tracking-wider truncate">
                                Mi Perfil
                            </div>
                        </div>
                    </button>

                    {/* Desktop Hover Tooltip/Popup - Posicionado ARRIBA */}
                    <div className={`
                        absolute bottom-[calc(100%+4px)] left-[10px] right-[10px] w-[calc(100%-20px)] p-4 rounded-2xl shadow-2xl border z-[999999]
                        transition-all duration-300 opacity-0 invisible group-hover:opacity-100 group-hover:visible animate-fade-in
                        ${isDarkMode ? 'bg-slate-950 border-white/10 shadow-black' : 'bg-white border-slate-200 shadow-slate-200/60'}
                        ${isCollapsed ? 'lg:left-[72px] lg:bottom-0 lg:ml-0 lg:w-[240px]' : ''}
                    `}>
                        {/* User Info */}
                        <div className="flex items-center gap-3 mb-5 border-b pb-4 border-white/5">
                            <div className={`w-10 h-10 flex-shrink-0 rounded-full flex items-center justify-center shadow-sm ${isDarkMode ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-900'}`}>
                                <svg className="w-5 h-5 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                </svg>
                            </div>
                            <div className="overflow-hidden">
                                <div className={`text-sm font-black truncate tracking-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    {currentUser?.firstName} {currentUser?.lastName}
                                </div>
                                <div className="text-[10px] text-blue-500 font-black uppercase tracking-[0.2em] truncate mt-0.5 opacity-80">
                                    {currentUser?.role}
                                </div>
                            </div>
                        </div>

                        {/* Connection Status - Compact */}
                        <div className="mb-5 px-1">
                            <ConnectionStatus />
                        </div>

                        {/* User Actions */}
                        <div className="space-y-2">
                            <button
                                onClick={() => {
                                    setShowPasswordModal(true);
                                    setError(null);
                                    setSuccess(false);
                                    setPasswords({ current: '', next: '', confirm: '' });
                                }}
                                className={`w-full flex items-center justify-center space-x-2 px-4 py-2.5 rounded-xl transition-all border ${isDarkMode
                                        ? 'bg-white/5 border-white/5 hover:bg-white/10 text-slate-300'
                                        : 'bg-slate-50 border-slate-100 hover:bg-slate-100 text-slate-700'
                                    } group/btn active:scale-95`}
                            >
                                <svg className="w-3.5 h-3.5 opacity-50 group-hover/btn:rotate-12 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                </svg>
                                <span className="font-black text-[9px] uppercase tracking-[0.2em]">Seguridad</span>
                            </button>

                            <button
                                onClick={logout}
                                className="w-full flex items-center justify-center space-x-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 px-4 py-2.5 rounded-xl transition-all border border-red-500/20 active:scale-95"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                                </svg>
                                <span className="font-black text-[9px] uppercase tracking-[0.2em]">Cerrar Sesión</span>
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
