import React from 'react';
import ReactDOM from 'react-dom';
import { useNotifications, ToastNotification } from '../contexts/NotificationContext';
import { useTheme } from '../contexts/ThemeContext';

const Toast: React.FC<{ toast: ToastNotification }> = ({ toast }) => {
    const { isDarkMode } = useTheme();
    const { removeToast, setFocusedEmergencyId } = useNotifications();

    const handleFocus = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest('button')) return;
        if (toast.emergency?.id) {
            setFocusedEmergencyId(toast.emergency.id);
        }
    };

    const getIcon = () => {
        const glowClass = toast.type === 'emergency' ? 'shadow-[0_0_15px_rgba(239,68,68,0.5)]' :
            toast.type === 'success' ? 'shadow-[0_0_15px_rgba(34,197,94,0.5)]' :
                'shadow-[0_0_15px_rgba(59,130,246,0.5)]';

        const bgClass = toast.type === 'emergency' ? 'bg-red-500' :
            toast.type === 'success' ? 'bg-green-500' :
                toast.type === 'error' ? 'bg-red-600' : 'bg-blue-500';

        return (
            <div className={`p-2.5 ${bgClass} rounded-xl ${glowClass} text-white transition-transform duration-500 group-hover:scale-110`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {toast.type === 'emergency' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />}
                    {toast.type === 'success' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />}
                    {toast.type === 'error' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />}
                    {toast.type === 'info' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />}
                </svg>
            </div>
        );
    };

    const getTypeClasses = () => {
        if (isDarkMode) {
            switch (toast.type) {
                case 'emergency': return 'border-red-500/30 bg-slate-900/60 ring-1 ring-red-500/10 shadow-red-500/10';
                case 'success': return 'border-green-500/30 bg-slate-900/60 ring-1 ring-green-500/10 shadow-green-500/10';
                case 'error': return 'border-red-500/30 bg-slate-900/60 ring-1 ring-red-500/10 shadow-red-500/10';
                default: return 'border-blue-500/30 bg-slate-900/60 ring-1 ring-blue-500/10 shadow-blue-500/10';
            }
        } else {
            return 'border-slate-200 bg-white/70 shadow-slate-200/50';
        }
    };

    return (
        <div
            onClick={handleFocus}
            className={`w-[400px] backdrop-blur-2xl border rounded-2xl shadow-2xl p-4 animate-ghost-slide pointer-events-auto relative overflow-hidden group transition-all duration-500 ${getTypeClasses()} 
            ${isDarkMode ? 'text-white' : 'text-slate-900'} ${toast.emergency ? 'cursor-pointer hover:border-white/30 hover:shadow-white/5' : ''}`}
        >
            {/* Ghost Glass Overlay Pattern */}
            <div className="absolute inset-0 opacity-[0.05] pointer-events-none technical-mesh"></div>

            {/* Shine effect animation */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shine"></div>
            </div>

            {/* Top Border Reflection (High-end glass look) */}
            <div className="absolute top-0 left-4 right-4 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>

            <div className="flex items-start gap-4 relative z-10">
                <div className="shrink-0">{getIcon()}</div>

                <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                            <div className={`w-1 h-3 rounded-full ${toast.type === 'emergency' ? 'bg-red-500' : 'bg-blue-500'}`}></div>
                            <h4 className={`text-[10px] font-black uppercase tracking-[0.2em] font-mono ${toast.type === 'emergency' ? 'text-red-500' : (isDarkMode ? 'text-blue-400' : 'text-blue-700')}`}>
                                {toast.title}
                            </h4>
                        </div>
                        <span className="text-[9px] font-mono opacity-40 font-bold">
                            {new Date(toast.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                    </div>

                    <p className={`text-sm font-semibold leading-relaxed mb-3 ${isDarkMode ? 'text-slate-200' : 'text-slate-700'}`}>
                        {toast.message}
                    </p>

                    {toast.emergency && (
                        <div className={`flex flex-col gap-2.5 p-3 rounded-xl border backdrop-blur-md ${isDarkMode ? 'bg-black/30 border-white/5 shadow-inner' : 'bg-white/40 border-slate-200'}`}>
                            <div className="flex items-center justify-between">
                                <span className="text-[9px] font-black text-blue-400 uppercase tracking-widest bg-blue-500/10 px-2 py-1 rounded-md border border-blue-500/20">
                                    {toast.emergency.triggerType === 'panic_button' ? 'PANIC_SIGNAL' :
                                        toast.emergency.triggerType === 'medical' ? 'MEDICAL_SIGNAL' :
                                            toast.emergency.triggerType === 'accident' ? 'ACCIDENT_SIGNAL' :
                                                toast.emergency.triggerType.toUpperCase()}
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <span className="text-[8px] font-mono opacity-30">HEX_UID:</span>
                                    <span className="text-[9px] font-mono font-bold text-blue-500/80">{toast.emergency.id.split('-')[0].toUpperCase()}</span>
                                </div>
                            </div>

                            {toast.emergency.userProfile && (
                                <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-[12px] font-black border ${isDarkMode ? 'bg-slate-800/50 border-white/10 text-white' : 'bg-slate-100 border-slate-200 text-slate-800'}`}>
                                        {(toast.emergency.userProfile.fullName || toast.emergency.userProfile.name || '?')[0]}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="text-[12px] font-bold truncate tracking-tight">
                                            {toast.emergency.userProfile.fullName || toast.emergency.userProfile.name || 'ANONYMOUS_USER'}
                                        </div>
                                        {toast.emergency.location?.address?.neighborhood && (
                                            <div className="text-[10px] opacity-50 font-medium truncate flex items-center gap-1">
                                                <svg className="w-3 h-3 text-red-500/70" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                                                {toast.emergency.location.address.neighborhood}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <button
                    onClick={(e) => { e.stopPropagation(); removeToast(toast.id); }}
                    className={`shrink-0 p-1.5 rounded-lg transition-all duration-300 ${isDarkMode ? 'text-white/20 hover:text-white hover:bg-white/10' : 'text-slate-300 hover:text-slate-600 hover:bg-slate-100'}`}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
            </div>

            {/* Progress bar (Technical style) */}
            {toast.type !== 'emergency' && (
                <div className="absolute bottom-0 left-0 w-full h-[2px] bg-slate-800/10">
                    <div className={`h-full animate-progress-bar ${toast.type === 'success' ? 'bg-green-500/50' : 'bg-blue-500/50'}`}></div>
                </div>
            )}
        </div>
    );
};

export const ToastContainer: React.FC = () => {
    const { toasts } = useNotifications();

    if (toasts.length === 0) return null;

    return ReactDOM.createPortal(
        <div className="fixed inset-0 z-[99999999] flex flex-col items-end p-6 pt-24 gap-4 pointer-events-none">
            {toasts.map(toast => (
                <Toast key={toast.id} toast={toast} />
            ))}
        </div>,
        document.body
    );
};
