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
        // Solo mostramos icono si no es una emergencia para no saturar
        if (toast.type === 'emergency' || toast.type === 'attending' || toast.type === 'resolved') {
            return null;
        }

        const bgClass =
            toast.type === 'success' ? 'bg-green-500' :
                toast.type === 'error' ? 'bg-red-600' : 'bg-blue-500';

        return (
            <div className={`p-2.5 ${bgClass} rounded-xl text-white transition-transform duration-500 group-hover:scale-110 shadow-lg`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {toast.type === 'success' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />}
                    {toast.type === 'error' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />}
                    {toast.type === 'info' && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />}
                </svg>
            </div>
        );
    };

    const getTypeClasses = () => {
        const glow =
            toast.type === 'emergency' ? 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.3)] shadow-red-500/20' :
                toast.type === 'attending' ? 'border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.3)] shadow-orange-500/20' :
                    toast.type === 'resolved' ? 'border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.3)] shadow-green-500/20' :
                        toast.type === 'cancelled' ? 'border-slate-500' :
                            toast.type === 'success' ? 'border-green-500' :
                                toast.type === 'error' ? 'border-red-600 shadow-[0_0_15px_rgba(239,68,68,0.3)]' : 'border-blue-500/30';

        if (isDarkMode) {
            return `${glow} bg-slate-950/80 ring-1 ring-white/5`;
        } else {
            return `${glow} bg-white/90 border-slate-200`;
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
                {getIcon() && (
                    <div className="shrink-0">{getIcon()}</div>
                )}

                <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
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
                            {new Date(toast.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    </div>

                    <div className="mb-4">
                        {toast.emergency ? (
                            <div className="flex flex-col gap-1">
                                <div className={`text-xl font-mono font-black tracking-tighter ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    <span className="text-sm opacity-40 mr-1">ALERTA</span>
                                    #{toast.emergency.id.split('_')[1] || toast.emergency.id.substring(0, 6)}
                                </div>
                                <p className={`text-[11px] font-medium opacity-60 leading-tight ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                                    {toast.message.split('.')[0]} {/* Simplificamos quitando el 'Por favor...' */}
                                </p>
                            </div>
                        ) : (
                            <p className={`text-[13px] font-black leading-relaxed ${isDarkMode ? 'text-slate-100' : 'text-slate-900'}`}>
                                {toast.message}
                            </p>
                        )}
                    </div>

                    {toast.emergency && (
                        <button
                            onClick={handleFocus}
                            className={`w-full py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all
                                ${toast.type === 'emergency' ? 'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20' :
                                    toast.type === 'attending' ? 'bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/20' :
                                        'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-500/20'}`}
                        >
                            VER DETALLES EN MAPA
                        </button>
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
