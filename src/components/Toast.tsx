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
        const glowClass =
            toast.type === 'emergency' ? 'shadow-[0_0_15px_rgba(239,68,68,0.5)]' :
                toast.type === 'attending' ? 'shadow-[0_0_15px_rgba(249,115,22,0.5)]' :
                    toast.type === 'resolved' ? 'shadow-[0_0_15px_rgba(34,197,94,0.5)]' :
                        toast.type === 'cancelled' ? 'shadow-[0_0_15px_rgba(100,116,139,0.5)]' :
                            toast.type === 'success' ? 'shadow-[0_0_15px_rgba(34,197,94,0.5)]' :
                                'shadow-[0_0_15px_rgba(59,130,246,0.5)]';

        const bgClass =
            toast.type === 'emergency' ? 'bg-red-500' :
                toast.type === 'attending' ? 'bg-orange-500' :
                    toast.type === 'resolved' ? 'bg-green-500' :
                        toast.type === 'cancelled' ? 'bg-slate-500' :
                            toast.type === 'success' ? 'bg-green-500' :
                                toast.type === 'error' ? 'bg-red-600' : 'bg-blue-500';

        return (
            <div className={`p-2.5 ${bgClass} rounded-xl ${glowClass} text-white transition-transform duration-500 group-hover:scale-110`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {toast.type === 'emergency' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />}
                    {(toast.type === 'success' || toast.type === 'resolved') && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />}
                    {toast.type === 'error' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />}
                    {toast.type === 'attending' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />}
                    {toast.type === 'cancelled' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />}
                    {toast.type === 'info' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />}
                </svg>
            </div>
        );
    };

    const getTypeClasses = () => {
        if (isDarkMode) {
            switch (toast.type) {
                case 'emergency': return 'border-red-500/30 bg-slate-900/60 ring-1 ring-red-500/10 shadow-red-500/10';
                case 'attending': return 'border-orange-500/30 bg-slate-900/60 ring-1 ring-orange-500/10 shadow-orange-500/10';
                case 'resolved': return 'border-green-500/30 bg-slate-900/60 ring-1 ring-green-500/10 shadow-green-500/10';
                case 'cancelled': return 'border-slate-500/30 bg-slate-900/60 ring-1 ring-slate-500/10 shadow-slate-500/10';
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
            className={`w-[420px] backdrop-blur-3xl border rounded-2xl shadow-2xl p-5 animate-ghost-slide pointer-events-auto relative overflow-hidden group transition-all duration-500 ${getTypeClasses()} 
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
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <div className={`w-1 h-3 rounded-full 
                                ${toast.type === 'emergency' ? 'bg-red-500' :
                                    toast.type === 'attending' ? 'bg-orange-500' :
                                        toast.type === 'resolved' ? 'bg-green-500' :
                                            toast.type === 'cancelled' ? 'bg-slate-500' :
                                                'bg-blue-500'}`}></div>
                            <h4 className={`text-[10px] font-black uppercase tracking-[0.2em] font-mono 
                                ${toast.type === 'emergency' ? 'text-red-500' :
                                    toast.type === 'attending' ? 'text-orange-500' :
                                        toast.type === 'resolved' ? 'text-green-500' :
                                            toast.type === 'cancelled' ? 'text-slate-500' :
                                                (isDarkMode ? 'text-blue-400' : 'text-blue-700')}`}>
                                {toast.title}
                            </h4>
                        </div>
                        <span className="text-[9px] font-mono opacity-40 font-bold">
                            {new Date(toast.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        </span>
                    </div>

                    <p className={`text-[13px] font-black leading-relaxed mb-4 ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                        {toast.message}
                    </p>

                    {toast.emergency && (
                        <div className={`flex flex-col gap-3 p-3.5 rounded-xl border backdrop-blur-md ${isDarkMode ? 'bg-black/30 border-white/5 shadow-inner' : 'bg-white/40 border-slate-200'}`}>
                            <div className="flex items-center justify-between">
                                <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-md border
                                    ${toast.emergency.triggerType === 'panic_button' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-blue-500/10 border-blue-500/20 text-blue-400'}`}>
                                    {toast.emergency.triggerType.toUpperCase()}
                                </span>
                                <div className="flex items-center gap-1.5 opacity-30 font-mono text-[9px]">
                                    <span>#{toast.emergency.id.split('_').pop()?.substring(0, 8).toUpperCase()}</span>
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
                                            <div className="text-[10px] opacity-40 font-medium truncate flex items-center gap-1">
                                                <span>📍 {toast.emergency.location.address.neighborhood}</span>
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
