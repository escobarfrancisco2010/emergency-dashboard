import React, { useEffect, useState, SetStateAction } from 'react';
import ReactDOM from 'react-dom';
import { useNotifications, ToastNotification } from '../contexts/NotificationContext';
import { useTheme } from '../contexts/ThemeContext';
import { parseDate } from '../utils/dateUtils';

const Toast: React.FC<{ toast: ToastNotification; isQuiet?: boolean; index: number }> = ({ toast, isQuiet, index }) => {
    const { isDarkMode } = useTheme();
    const { removeToast, setFocusedEmergencyId } = useNotifications();

    const handleFocus = (e: React.MouseEvent) => {
        if ((e.target as HTMLElement).closest('button')) return;
        if (toast.emergency?.id) {
            setFocusedEmergencyId(toast.emergency.id);
        }
    };

    const getStatusColor = () => {
        switch (toast.type) {
            case 'emergency': return 'rgba(239, 68, 68, 1)';
            case 'attending': return 'rgba(249, 115, 22, 1)';
            case 'resolved': return 'rgba(16, 185, 129, 1)';
            case 'success': return 'rgba(34, 197, 94, 1)';
            case 'error': return 'rgba(239, 68, 68, 1)';
            default: return 'rgba(59, 130, 246, 1)';
        }
    };

    const getTypeClasses = () => {
        if (isDarkMode) {
            return isQuiet
                ? 'bg-slate-950/30 border-white/5 text-white/95 ring-1 ring-white/10'
                : 'bg-slate-950/60 border-white/5 text-white/95 ring-1 ring-white/10';
        } else {
            return isQuiet
                ? 'bg-white/30 border-slate-200 text-slate-900 shadow-xl ring-1 ring-black/5'
                : 'bg-white/60 border-slate-200 text-slate-900 shadow-xl ring-1 ring-black/5';
        }
    };

    return (
        <div
            onClick={handleFocus}
            className={`w-[360px] h-[90px] p-4 ${isQuiet ? 'backdrop-blur-[8px]' : 'backdrop-blur-[20px]'} border rounded-xl animate-ghost-slide pointer-events-auto relative group flex items-center transition-all duration-1000 ${getTypeClasses()} 
            ${toast.emergency ? 'cursor-pointer' : ''}`}
            style={{
                borderColor: `${getStatusColor()}`,
                borderWidth: '1.2px',
                borderStyle: 'solid',
                boxShadow: `0 10px 30px -10px rgba(0,0,0,0.5)`,
            }}
        >
            <div className="absolute inset-0 opacity-[0.02] pointer-events-none technical-mesh rounded-xl overflow-hidden"></div>

            <div className="flex-1 flex gap-4 items-center relative z-10 min-w-0">
                <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                        <span className="text-[8px] font-mono opacity-30">
                            {parseDate(toast.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    </div>

                    <div className="mb-0">
                        {toast.emergency ? (
                            <div className="flex flex-col gap-0">
                                <span className="text-xl font-black tracking-tight uppercase leading-tight">
                                    {toast.title}
                                </span>
                                <p className={`text-[10px] font-mono leading-tight opacity-60 truncate mt-0.5`}>
                                    {toast.message}
                                </p>
                            </div>
                        ) : (
                            <p className="text-[12px] font-bold leading-tight line-clamp-2 pr-2">
                                {toast.message}
                            </p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        onClick={(e) => { e.stopPropagation(); removeToast(toast.id); }}
                        className={`p-1.5 rounded-lg transition-all duration-300 ${isDarkMode ? 'text-white/20 hover:text-white hover:bg-white/10' : 'text-slate-300 hover:text-slate-600 hover:bg-slate-100'}`}
                    >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
            </div>

            <div className="absolute bottom-1.5 left-5 right-5 h-[1.2px] bg-white/5 rounded-full overflow-hidden">
                <div
                    className="h-full animate-progress-bar rounded-full opacity-60"
                    style={{
                        backgroundColor: getStatusColor(),
                        // Estabilizado a 30s para todas las alertas
                        animationDuration: '30s'
                    }}
                ></div>
            </div>
        </div>
    );
};

export const ToastContainer: React.FC = () => {
    const { toasts, isQuietMode, isDetailsCollapsed } = useNotifications();
    const [renderingToasts, setRenderingToasts] = useState<ToastNotification[]>([]);
    const [exitingIds, setExitingIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        const currentToastsIds = new Set(toasts.map(t => t.id));
        const renderingIds = new Set(renderingToasts.map(t => t.id));

        // Incorporar nuevos Toasts del contexto
        const newToasts = toasts.filter(t => !renderingIds.has(t.id));

        // Identificar quiénes deberían estar saliendo (estaban en rendering pero ya no en toasts)
        const shouldExitEntries = renderingToasts.filter(t => !currentToastsIds.has(t.id) && !exitingIds.has(t.id));

        if (newToasts.length > 0) {
            setRenderingToasts(prev => [...newToasts, ...prev]);
        }

        if (shouldExitEntries.length > 0) {
            const nextExiting = new Set(exitingIds);
            shouldExitEntries.forEach(t => nextExiting.add(t.id));
            setExitingIds(nextExiting);

            setTimeout(() => {
                setRenderingToasts(prev => prev.filter(t => currentToastsIds.has(t.id)));
                setExitingIds(prev => {
                    const next = new Set(prev);
                    shouldExitEntries.forEach(t => next.delete(t.id));
                    return next;
                });
            }, 1000);
        }
    }, [toasts, renderingToasts, exitingIds]);

    if (renderingToasts.length === 0) return null;

    // Límite de vista ultra-estricto para evitar saturación (Máximo 2)
    const maxVisible = 2;
    const activeRendering = renderingToasts.slice(0, maxVisible + exitingIds.size);

    // Reducimos el GAP al mínimo (gap-1) para que estén bien pegados
    // Repositioning to Top Right (Superior Derecha)
    // If isQuietMode is true (panel is open) AND it's NOT collapsed, we shift left
    const shouldShift = isQuietMode && !isDetailsCollapsed;
    
    const containerClasses = shouldShift
        ? "fixed top-20 sm:top-24 right-[calc(32vw+1rem)] md:right-[calc(32vw+2rem)] lg:right-[calc(32vw+2rem)] z-[99999999] flex flex-col items-end gap-1.5 transition-all duration-1000 pointer-events-none"
        : "fixed top-20 sm:top-24 right-4 sm:right-8 z-[99999999] flex flex-col items-end gap-2 transition-all duration-1000 pointer-events-none";

    return ReactDOM.createPortal(
        <div className={containerClasses}>
            {activeRendering.map((toast, index) => {
                const isExiting = exitingIds.has(toast.id);
                return (
                    <div
                        key={toast.id}
                        className={`transition-all duration-1000 transform origin-top ${isExiting ? 'opacity-0 scale-90 -translate-y-4' : 'opacity-100 scale-100 translate-y-0'}`}
                        style={{
                            maxHeight: isExiting ? '0px' : '90px',
                            // Margen mínimo entre ellos (4px)
                            marginTop: isExiting ? '0px' : '4px',
                            pointerEvents: isExiting ? 'none' : 'auto',
                            overflow: 'visible'
                        }}
                    >
                        <Toast toast={toast} isQuiet={isQuietMode} index={index} />
                    </div>
                );
            })}
        </div>,
        document.body
    );
};
