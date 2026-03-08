import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';
import { notificationService } from '../services/NotificationService';
import { useNotifications } from '../contexts/NotificationContext';
import { webSocketService } from '../services/WebSocketService';

const NotificationBell: React.FC = () => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [isVisualEnabled, setIsVisualEnabled] = useState(true);
  const [isNotificationEnabled, setIsNotificationEnabled] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'alerts' | 'settings'>('alerts');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { unreadCount, markAllAsRead, addToast, history, clearHistory, setFocusedEmergencyId } = useNotifications();

  useEffect(() => {
    // Cargar configuración guardada
    const savedSound = localStorage.getItem('notification-sound-enabled');
    const savedVisual = localStorage.getItem('notification-visual-enabled');
    const savedNotification = localStorage.getItem('notification-browser-enabled');

    if (savedSound !== null) setIsSoundEnabled(savedSound === 'true');
    if (savedVisual !== null) setIsVisualEnabled(savedVisual === 'true');
    if (savedNotification !== null) setIsNotificationEnabled(savedNotification === 'true');
  }, []);

  // Cerrar dropdown al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const isClickInsideBell = dropdownRef.current && dropdownRef.current.contains(target);
      const isClickInsidePortal = (target as HTMLElement).closest('.notification-portal-dropdown');

      if (!isClickInsideBell && !isClickInsidePortal) {
        setIsDropdownOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleSoundToggle = () => {
    const newValue = !isSoundEnabled;
    setIsSoundEnabled(newValue);
    notificationService.setSoundEnabled(newValue);
    localStorage.setItem('notification-sound-enabled', newValue.toString());
  };

  const handleVisualToggle = () => {
    const newValue = !isVisualEnabled;
    setIsVisualEnabled(newValue);
    notificationService.setVisualEnabled(newValue);
    localStorage.setItem('notification-visual-enabled', newValue.toString());
  };

  const handleNotificationToggle = () => {
    const newValue = !isNotificationEnabled;
    setIsNotificationEnabled(newValue);
    notificationService.setNotificationEnabled(newValue);
    localStorage.setItem('notification-browser-enabled', newValue.toString());
  };

  const testNotification = () => {
    // 1. Aviso de inicio de simulación
    addToast({
      type: 'info',
      title: '🧪 SIMULACIÓN INICIADA',
      message: 'Preparando entorno de prueba. La emergencia llegará en 5 segundos...'
    });

    // 2. Esperar 5 segundos
    setTimeout(() => {
      const mockEmergencyId = `EMG_DEMO_${Math.floor(Math.random() * 1000)}`;

      // Simular mensaje de Red real enviándolo al BACKEND
      const mockEmergencyData = {
        type: 'simulate_emergency', // Nuevo tipo manejado por el servidor
        emergencyId: mockEmergencyId,
        triggerType: '📱 Prueba Maestra (Real)',
        status: 'active',
        location: {
          latitude: -25.2819,
          longitude: -57.6350,
          address: { city: 'Asunción', street: 'Palma y Chile', district: 'Centro' }
        },
        userProfile: {
          name: 'Juan Pérez (REAL-TEST)',
          phone: '+595 981 000 000',
          email: 'demo@emergency.com'
        },
        medicalProfile: {
          bloodType: 'O+',
          allergies: ['Ninguna'],
          conditions: ['Simulacro de sistema real']
        },
        contacts: [
          { name: 'Contacto Emergencia 1', phone: '911' }
        ]
      };

      // Enviar al servidor - esto creará la entrada en DB y notificará a todos
      try {
        webSocketService.sendMessage(mockEmergencyData);
      } catch (err) {
        console.error('Error enviando simulación al backend:', err);
        // Fallback local si el backend no está listo
        webSocketService.emit('emergency_activated', {
          type: 'emergency_activated',
          emergency: { ...mockEmergencyData, id: mockEmergencyId }
        });
      }
    }, 5000);

    // Cerramos el dropdown para ver la cuenta regresiva en los Toasts
    setIsDropdownOpen(false);
  };

  const getNotificationStatus = () => {
    const activeCount = [isSoundEnabled, isVisualEnabled, isNotificationEnabled].filter(Boolean).length;
    return activeCount;
  };

  return (
    <div className="relative" ref={dropdownRef} style={{ zIndex: 999998 }}>
      {/* Campanita */}
      <button
        onClick={() => {
          const newState = !isDropdownOpen;
          setIsDropdownOpen(newState);
          if (newState) markAllAsRead();
        }}
        className={`relative p-3 rounded-xl transition-all duration-300 group backdrop-blur-sm ${isDarkMode
          ? 'bg-white/5 hover:bg-white/10 border border-white/10'
          : 'bg-white/40 hover:bg-white/60 border border-slate-200/50'
          }`}
        title="Configuración de Notificaciones"
      >
        <div className="relative">
          {/* Icono de campanita */}
          <svg
            className={`w-6 h-6 transition-colors ${isDarkMode
              ? 'text-gray-300 group-hover:text-blue-400'
              : 'text-slate-600 group-hover:text-blue-600'
              }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>

          {/* Indicador de estado (Alertas no leídas) */}
          {unreadCount > 0 && (
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center animate-bounce shadow-lg shadow-red-500/50">
              <span className="text-white text-[10px] font-bold">{unreadCount}</span>
            </div>
          )}
        </div>
      </button>

      {/* Dropdown usando Portal */}
      {isDropdownOpen && ReactDOM.createPortal(
        <div
          className={`fixed top-24 right-6 w-80 backdrop-blur-3xl rounded-2xl shadow-2xl border overflow-hidden animate-fade-in notification-portal-dropdown ${isDarkMode ? 'bg-slate-900/60 border-white/10' : 'bg-white/80 border-slate-200/50'}`}
          style={{ zIndex: 9999999 }}
        >
          {/* Header del dropdown con TABS */}
          <div className={`${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50/70 border-slate-200/50'} border-b shrink-0`}>
            <div className="flex px-1">
              <button
                onClick={() => setActiveTab('alerts')}
                className={`flex-1 py-3 text-sm font-bold transition-all border-b-2 flex items-center justify-center space-x-2
                  ${activeTab === 'alerts'
                    ? 'border-blue-500 text-blue-500'
                    : 'border-transparent text-slate-500 hover:text-slate-300'}`}
              >
                <span>📢</span>
                <span>Alertas</span>
                {history.length > 0 && (
                  <span className="bg-blue-500 text-white text-[10px] px-1.5 py-0.5 rounded-full ml-1">
                    {history.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`flex-1 py-3 text-sm font-bold transition-all border-b-2 flex items-center justify-center space-x-2
                  ${activeTab === 'settings'
                    ? 'border-blue-500 text-blue-500'
                    : 'border-transparent text-slate-500 hover:text-slate-300'}`}
              >
                <span>⚙️</span>
                <span>Ajustes</span>
              </button>
            </div>
          </div>

          {/* Contenido Dinámico según Pestaña */}
          <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
            {activeTab === 'alerts' ? (
              /* LISTA DE ALERTAS */
              <div className="p-2 space-y-2">
                <div className="flex justify-between items-center px-2 py-1">
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>Recientes</span>
                  {history.length > 0 && (
                    <button
                      onClick={clearHistory}
                      className="text-[10px] text-blue-500 hover:text-blue-400 font-bold uppercase"
                    >
                      Limpiar todo
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <div className="py-12 text-center">
                    <div className="text-4xl mb-3 opacity-20">📭</div>
                    <p className={`text-sm ${classes.textSecondary}`}>No tienes alertas recientes</p>
                  </div>
                ) : (
                  history.map(toast => (
                    <div
                      key={toast.id}
                      onClick={() => {
                        if (toast.emergency?.id) {
                          setFocusedEmergencyId(toast.emergency.id);
                          setIsDropdownOpen(false);
                        }
                      }}
                      className={`p-3 rounded-xl border transition-all relative group shadow-sm
                        ${toast.emergency ? 'cursor-pointer hover:scale-[1.02] hover:shadow-md' : ''}
                        ${toast.type === 'emergency'
                          ? (isDarkMode ? 'bg-red-500/10 border-red-500/30 hover:bg-red-500/20' : 'bg-red-50 border-red-200 hover:bg-red-100')
                          : (isDarkMode ? 'bg-white/[0.03] border-white/5 hover:bg-white/[0.06]' : 'bg-white border-slate-100 hover:bg-slate-50')}`}
                    >
                      <div className="flex items-start space-x-3">
                        <span className="text-xl mt-0.5">
                          {toast.type === 'emergency' ? '🚨' : 'ℹ️'}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="flex justify-between items-start">
                            <h4 className={`text-xs font-black uppercase tracking-wider ${toast.type === 'emergency' ? 'text-red-500' : classes.textPrimary}`}>
                              {toast.title}
                            </h4>
                            <span className="text-[10px] text-slate-500 tabular-nums">
                              {new Date(toast.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className={`text-xs mt-1 leading-relaxed line-clamp-2 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                            {toast.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              /* CONFIGURACIÓN */
              <div className="p-6 space-y-6">
                {/* Sonido */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className={`font-medium ${classes.textPrimary} flex items-center space-x-2`}>
                      <span>🔊</span>
                      <span>Sonido de Alerta</span>
                    </div>
                    <div className={`text-sm ${classes.textSecondary} ml-6 text-xs`}>Beep de emergencia</div>
                  </div>
                  <button
                    onClick={handleSoundToggle}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${isSoundEnabled ? 'bg-blue-500' : (isDarkMode ? 'bg-gray-600' : 'bg-gray-300')}`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isSoundEnabled ? 'translate-x-5.5' : 'translate-x-1'}`} />
                  </button>
                </div>

                {/* Flash Visual */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className={`font-medium ${classes.textPrimary} flex items-center space-x-2`}>
                      <span>⚡</span>
                      <span>Flash Visual</span>
                    </div>
                    <div className={`text-sm ${classes.textSecondary} ml-6 text-xs`}>Parpadeo rojo</div>
                  </div>
                  <button
                    onClick={handleVisualToggle}
                    className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${isVisualEnabled ? 'bg-blue-500' : (isDarkMode ? 'bg-gray-600' : 'bg-gray-300')}`}
                  >
                    <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${isVisualEnabled ? 'translate-x-5.5' : 'translate-x-1'}`} />
                  </button>
                </div>

                {/* Separador */}
                <div className={`border-t ${classes.borderPrimary} pt-4`}>
                  {/* Botón de Prueba */}
                  <button
                    onClick={testNotification}
                    className={`w-full ${isDarkMode ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-500 hover:bg-blue-600'} text-white px-4 py-2.5 rounded-xl transition-all text-xs font-bold flex items-center justify-center space-x-2 active:scale-95`}
                  >
                    <span>🧪</span>
                    <span>Probar Alerta Maestro</span>
                  </button>
                </div>

                {/* Estado de Permisos */}
                <div className={`text-[10px] ${classes.textSecondary} text-center opacity-60`}>
                  Navegador: {Notification.permission === 'granted' ? '✅ Concedido' : '⚠️ Pendiente'}
                </div>
              </div>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default NotificationBell;
