import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { Emergency } from '../services/WebSocketService';

export interface ToastNotification {
    id: string;
    type: 'emergency' | 'success' | 'error' | 'info' | 'attending' | 'resolved' | 'cancelled';
    title: string;
    message: string;
    emergency?: Emergency;
    timestamp: Date;
}

interface NotificationContextType {
    toasts: ToastNotification[];
    history: ToastNotification[];
    unreadCount: number;
    addToast: (toast: Omit<ToastNotification, 'id' | 'timestamp'>) => void;
    removeToast: (id: string) => void;
    clearToasts: () => void;
    markAllAsRead: () => void;
    clearHistory: () => void;
    focusedEmergencyId: string | null;
    focusTrigger: number;
    setFocusedEmergencyId: (id: string | null) => void;
    setNotificationsHistory: (notifications: ToastNotification[]) => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [toasts, setToasts] = useState<ToastNotification[]>([]);
    const [history, setHistory] = useState<ToastNotification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [focusedEmergencyId, setFocusedEmergencyIdState] = useState<string | null>(null);
    const [focusTrigger, setFocusTrigger] = useState(0);

    const setFocusedEmergencyId = useCallback((id: string | null) => {
        setFocusedEmergencyIdState(id);
        if (id) {
            setFocusTrigger(prev => prev + 1);
        }
    }, []);

    // Initialize audio context for synthesized alert
    const playAlertSound = useCallback(() => {
        try {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
            const context = new AudioContext();
            const oscillator = context.createOscillator();
            const gainNode = context.createGain();

            oscillator.type = 'square';
            oscillator.frequency.setValueAtTime(880, context.currentTime); // A5 note
            oscillator.frequency.exponentialRampToValueAtTime(440, context.currentTime + 0.5); // Slide down to A4

            gainNode.gain.setValueAtTime(0.1, context.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.5);

            oscillator.connect(gainNode);
            gainNode.connect(context.destination);

            oscillator.start();
            oscillator.stop(context.currentTime + 0.5);
        } catch (e) {
            console.log('Audio error:', e);
        }
    }, []);

    const addToast = useCallback((toast: Omit<ToastNotification, 'id' | 'timestamp'>) => {
        const id = Math.random().toString(36).substr(2, 9);
        const newToast: ToastNotification = {
            ...toast,
            id,
            timestamp: new Date()
        };

        // 1. Agregar a popups visibles (máximo 5)
        setToasts(prev => [newToast, ...prev].slice(0, 5));

        // 2. Agregar al historial (máximo 20)
        setHistory(prev => [newToast, ...prev].slice(0, 20));
        setUnreadCount(prev => prev + 1);

        // Sonido
        if (toast.type === 'emergency') {
            playAlertSound();
        }

        // Auto-quitar de la pantalla (SOLO del array de toasts, no de history)
        if (toast.type !== 'emergency') {
            setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== id));
            }, 5000);
        }
    }, [playAlertSound]);

    const removeToast = useCallback((id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
        // No lo quitamos de history para que persista en la campana
    }, []);

    const clearToasts = useCallback(() => {
        setToasts([]);
    }, []);

    const markAllAsRead = useCallback(() => {
        setUnreadCount(0);
    }, []);

    const clearHistory = useCallback(() => {
        setHistory([]);
        setUnreadCount(0);
    }, []);

    const setNotificationsHistory = useCallback((notifications: any[]) => {
        const formatted = notifications.map(n => ({
            ...n,
            timestamp: new Date(n.timestamp)
        })) as ToastNotification[];
        setHistory(formatted);
        // Opcionalmente podrías contar las no leídas si el servidor las enviara
    }, []);

    return (
        <NotificationContext.Provider value={{
            toasts,
            history,
            unreadCount,
            addToast,
            removeToast,
            clearToasts,
            markAllAsRead,
            clearHistory,
            focusedEmergencyId,
            focusTrigger,
            setFocusedEmergencyId,
            setNotificationsHistory
        }}>
            {children}
        </NotificationContext.Provider>
    );
};

export const useNotifications = () => {
    const context = useContext(NotificationContext);
    if (context === undefined) {
        throw new Error('useNotifications must be used within a NotificationProvider');
    }
    return context;
};
