import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { Emergency } from '../types';
import { parseDate } from '../utils/dateUtils';
import { notificationService } from '../services/NotificationService';

export interface ToastNotification {
    id: string;
    type: 'emergency' | 'success' | 'error' | 'info' | 'attending' | 'resolved' | 'cancelled' | 'reinforcements';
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
    isQuietMode: boolean;
    setIsQuietMode: (quiet: boolean) => void;
    isDetailsCollapsed: boolean;
    setIsDetailsCollapsed: (collapsed: boolean) => void;
    isSoundEnabled: boolean;
    setIsSoundEnabled: (enabled: boolean) => void;
    isHistoryOpen: boolean;
    setIsHistoryOpen: (open: boolean) => void;
    activeTab: 'alerts' | 'settings';
    setActiveTab: (tab: 'alerts' | 'settings') => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [toasts, setToasts] = useState<ToastNotification[]>([]);
    const [history, setHistory] = useState<ToastNotification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isQuietMode, setIsQuietMode] = useState(false);
    const [isDetailsCollapsed, setIsDetailsCollapsed] = useState(false);
    const [isSoundEnabled, setIsSoundEnabledState] = useState(() => {
        const saved = localStorage.getItem('app_sound_enabled');
        return saved !== null ? JSON.parse(saved) : true;
    });
    const [focusedEmergencyId, setFocusedEmergencyIdState] = useState<string | null>(null);
    const [focusTrigger, setFocusTrigger] = useState(0);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'alerts' | 'settings'>('alerts');

    // Cola para gestionar el flujo de notificaciones y evitar saturación
    const [toastQueue, setToastQueue] = useState<ToastNotification[]>([]);
    const processingRef = useRef(false);

    const setIsSoundEnabled = useCallback((enabled: boolean) => {
        setIsSoundEnabledState(enabled);
        localStorage.setItem('app_sound_enabled', JSON.stringify(enabled));
    }, []);

    const setFocusedEmergencyId = useCallback((id: string | null) => {
        setFocusedEmergencyIdState(id);
        if (id) {
            setFocusTrigger(prev => prev + 1);
        }
    }, []);

    // Initialize audio context for synthesized alert
    const playAlertSound = useCallback(() => {
        try {
            const AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
            if (!AudioContext) return;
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

    // Procesador de la cola: Saca un elemento de la cola cada 2 segundos (ritmo Zen)
    useEffect(() => {
        if (toastQueue.length > 0 && !processingRef.current) {
            processingRef.current = true;

            const nextToast = toastQueue[0];

            // 1. Mostrar en pantalla (Máximo 2 para foco total)
            setToasts(prev => {
                const alreadyVisible = prev.some(t => t.emergency?.id === nextToast.emergency?.id);
                if (alreadyVisible && nextToast.emergency?.id) {
                    // Si ya existe, actualizamos el mensaje en lugar de duplicar
                    return prev.map(t => t.emergency?.id === nextToast.emergency?.id ? nextToast : t);
                }
                return [nextToast, ...prev].slice(0, 2);
            });

            // 2. Ejecutar sonido si corresponde
            if (nextToast.type === 'emergency' && isSoundEnabled) {
                playAlertSound();
            }

            // 3. Programar el auto-cierre (Estandarizado a 30s)
            const duration = 30000;
            setTimeout(() => {
                setToasts(prev => prev.filter(t => t.id !== nextToast.id));
            }, duration);

            // 4. Ritmo de entrada Zen: Slower (2 segundos entre entradas)
            setTimeout(() => {
                setToastQueue(prev => prev.slice(1));
                processingRef.current = false;
            }, 2000);
        }
    }, [toastQueue, isSoundEnabled, playAlertSound]);

    const addToast = useCallback((toast: Omit<ToastNotification, 'id' | 'timestamp'>) => {
        const id = Math.random().toString(36).substr(2, 9);
        const newToast: ToastNotification = {
            ...toast,
            id,
            timestamp: new Date()
        };

        // Agregar al historial siempre (inmediato)
        setHistory(prev => [newToast, ...prev].slice(0, 20));
        setUnreadCount(prev => prev + 1);

        // Enviar a la cola de procesamiento visual (con chequeo de duplicados)
        setToastQueue(prev => {
            if (toast.emergency?.id && prev.some(t => t.emergency?.id === toast.emergency?.id)) {
                // Si ya está en la cola, actualizamos el que está ahí para que tenga la info más fresca
                return prev.map(t => t.emergency?.id === toast.emergency?.id ? newToast : t);
            }
            return [...prev, newToast];
        });

        // Disparar notificación nativa (fuera del navegador)
        try {
            if (newToast.type === 'emergency') {
                notificationService.notifyNewEmergency(newToast.emergency);
            } else if (newToast.type === 'reinforcements') {
                notificationService.notifyReinforcements(newToast.emergency);
            } else {
                notificationService.showBrowserNotification(newToast.title, {
                    body: newToast.message,
                    data: newToast.emergency,
                    tag: newToast.id
                });
            }
        } catch (error) {
            console.error('Error al disparar notificación nativa:', error);
        }
    }, []);

    const removeToast = useCallback((id: string) => {
        setToasts(prev => prev.filter(t => t.id !== id));
    }, []);

    const clearToasts = useCallback(() => {
        setToasts([]);
        setToastQueue([]);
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
            timestamp: parseDate(n.timestamp)
        })) as ToastNotification[];
        setHistory(formatted);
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
            setNotificationsHistory,
            isQuietMode,
            setIsQuietMode,
            isDetailsCollapsed,
            setIsDetailsCollapsed,
            isSoundEnabled,
            setIsSoundEnabled,
            isHistoryOpen,
            setIsHistoryOpen,
            activeTab,
            setActiveTab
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
