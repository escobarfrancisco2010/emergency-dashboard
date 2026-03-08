import React from 'react';
import ReactDOM from 'react-dom';
import { useNotifications, ToastNotification } from '../contexts/NotificationContext';
import { useTheme } from '../contexts/ThemeContext';

const Toast: React.FC<{ toast: ToastNotification }> = ({ toast }) => {
    const { isDarkMode } = useTheme();
    const { removeToast, setFocusedEmergencyId } = useNotifications();

    const handleFocus = () => {
        if (toast.emergency?.id) {
            setFocusedEmergencyId(toast.emergency.id);
        }
    };

    const getIcon = () => {
        switch (toast.type) {
            case 'emergency': return '🚨';
            case 'success': return '✅';
            case 'error': return '❌';
            default: return 'ℹ️';
        }
    };

    const getTypeClasses = () => {
        switch (toast.type) {
            case 'emergency': return isDarkMode ? 'border-red-500/50 bg-red-500/10' : 'border-red-200 bg-red-50';
            case 'success': return isDarkMode ? 'border-green-500/50 bg-green-500/10' : 'border-green-200 bg-green-50';
            case 'error': return isDarkMode ? 'border-red-500/50 bg-red-500/10' : 'border-red-200 bg-red-50';
            default: return isDarkMode ? 'border-blue-500/50 bg-blue-500/10' : 'border-blue-200 bg-blue-50';
        }
    };

    return (
        <div
            onClick={handleFocus}
            className={`w-80 sm:w-96 backdrop-blur-3xl border rounded-2xl shadow-2xl p-4 animate-slide-in-right pointer-events-auto relative overflow-hidden group transition-all duration-300 ${getTypeClasses()} 
            ${isDarkMode ? 'text-white' : 'text-slate-900'} ${toast.emergency ? 'cursor-pointer hover:scale-[1.02]' : ''}`}>

            {/* Glow effect for emergency */}
            {toast.type === 'emergency' && (
                <div className="absolute inset-0 bg-red-500/5 animate-pulse-slow pointer-events-none"></div>
            )}

            <div className="flex items-start space-x-3 relative z-10">
                <span className="text-2xl mt-0.5">{getIcon()}</span>
                <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm uppercase tracking-wider mb-1">
                        {toast.title}
                    </h4>
                    <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-slate-200' : 'text-slate-600'}`}>
                        {toast.message}
                    </p>
                    {toast.emergency && (
                        <div className={`mt-2 text-[10px] font-mono p-2 rounded-lg ${isDarkMode ? 'bg-black/40' : 'bg-white/40'}`}>
                            ID: {toast.emergency.id} | {new Date(toast.emergency.timestamp).toLocaleTimeString()}
                        </div>
                    )}
                </div>
                <button
                    onClick={() => removeToast(toast.id)}
                    className={`p-1 rounded-lg hover:bg-black/10 transition-colors ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}
                >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {/* Progress bar for auto-hide */}
            {toast.type !== 'emergency' && (
                <div className="absolute bottom-0 left-0 h-1 bg-blue-500/50 animate-progress-bar"></div>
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
