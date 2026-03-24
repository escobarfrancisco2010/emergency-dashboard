import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';
import { notificationService } from '../services/NotificationService';
import { useNotifications } from '../contexts/NotificationContext';
import { webSocketService } from '../services/WebSocketService';
import { settingsService } from '../services/settingsService';

const NotificationBell: React.FC = () => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const [isVisualEnabled, setIsVisualEnabled] = useState(true);
  const [isNotificationEnabled, setIsNotificationEnabled] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'alerts' | 'settings'>('alerts');
  const [bypassFirebase, setBypassFirebase] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const {
    unreadCount, markAllAsRead, addToast, history, clearHistory,
    setFocusedEmergencyId, isSoundEnabled, setIsSoundEnabled
  } = useNotifications();

  useEffect(() => {
    // Cargar configuración guardada
    const savedVisual = localStorage.getItem('notification-visual-enabled');
    const savedNotification = localStorage.getItem('notification-browser-enabled');

    if (savedVisual !== null) setIsVisualEnabled(savedVisual === 'true');
    if (savedNotification !== null) setIsNotificationEnabled(savedNotification === 'true');

    // Cargar configuraciones del backend
    const loadSettings = async () => {
      try {
        const dbSettings = await settingsService.getSetting('bypass_firebase');
        if (dbSettings && dbSettings.data && dbSettings.data.bypass_firebase !== undefined) {
          setBypassFirebase(Boolean(dbSettings.data.bypass_firebase));
        }
      } catch (error) {
        console.error('Error fetching backend settings', error);
      } finally {
        setIsLoadingSettings(false);
      }
    };
    loadSettings();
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
    setIsSoundEnabled(!isSoundEnabled);
  };

  const handleVisualToggle = () => {
    const newValue = !isVisualEnabled;
    setIsVisualEnabled(newValue);
    notificationService.setVisualEnabled(newValue);
    localStorage.setItem('notification-visual-enabled', newValue.toString());
  };

  const handleNotificationToggle = async () => {
    if ('Notification' in window && Notification.permission !== 'granted') {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        addToast({
          type: 'error',
          title: 'PERMISO DENEGADO',
          message: 'Debes habilitar las notificaciones en el navegador para recibir alertas fuera de la pestaña.'
        });
        return;
      }
    }
    
    const newValue = !isNotificationEnabled;
    setIsNotificationEnabled(newValue);
    notificationService.setNotificationEnabled(newValue);
    localStorage.setItem('notification-browser-enabled', newValue.toString());
  };

  const handleBypassToggle = async () => {
    const newValue = !bypassFirebase;
    setBypassFirebase(newValue);
    try {
      await settingsService.updateSetting('bypass_firebase', newValue);
      addToast({
        type: 'info',
        title: newValue ? 'Bypass de Firebase Activado' : 'Bypass de Firebase Desactivado',
        message: newValue ? 'El dashboard usará datos locales (SQLite) para historial y analíticas.' : 'El dashboard volverá a consultar los datos desde Firebase.'
      });
      // Recargar para aplicar cambios en todos los componentes
      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      setBypassFirebase(!newValue);
      addToast({
        type: 'error',
        title: 'Error de Configuración',
        message: 'No se pudo guardar la preferencia de Bypass de Firebase.'
      });
    }
  };

  const testNotification = () => {
    // Listas de datos para aleatorización
    const names = ["Carlos Mendoza", "Elena Villalba", "Rodrigo Espínola", "Sofía Duarte", "Miguel Angel Benítez", "Lucía Ortega"];
    const types = ["panic_button", "medical", "accident"];
    const typeLabels: Record<string, string> = {
      "panic_button": "🚨 Botón de Pánico (Móvil)",
      "medical": "🚑 Emergencia Médica",
      "accident": "🚗 Accidente de Tránsito"
    };
    const neighborhoods = [
      { name: "Villa Morra", lat: -25.2965, lng: -57.5794, street: "Avda. Mcal. López" },
      { name: "Sajonia", lat: -25.2825, lng: -57.6562, street: "Avda. Carlos A. López" },
      { name: "Los Laureles", lat: -25.3052, lng: -57.5681, street: "Calle Facundo Machaín" },
      { name: "Centro", lat: -25.2819, lng: -57.6350, street: "Calle Palma" },
      { name: "Las Mercedes", lat: -25.2797, lng: -57.6152, street: "Avda. Rep. de Colombia" }
    ];

    const randomName = names[Math.floor(Math.random() * names.length)];
    const randomType = types[Math.floor(Math.random() * types.length)];
    const randomLocale = neighborhoods[Math.floor(Math.random() * neighborhoods.length)];

    addToast({
      type: 'info',
      title: '🧪 SIMULACIÓN INICIADA',
      message: `Generando alerta móvil aleatoria para ${randomName}...`
    });

    setTimeout(() => {
      const mockEmergencyId = `MOB_TEST_${Math.floor(Math.random() * 8999) + 1000}`;

      const mockEmergencyData = {
        type: 'simulate_emergency',
        emergencyId: mockEmergencyId,
        triggerType: randomType,
        status: 'active',
        location: {
          latitude: randomLocale.lat + (Math.random() - 0.5) * 0.005,
          longitude: randomLocale.lng + (Math.random() - 0.5) * 0.005,
          address: { city: 'Asunción', street: randomLocale.street, neighborhood: randomLocale.name }
        },
        userProfile: {
          fullName: randomName,
          phone: `+595 9${Math.floor(Math.random() * 9)}1 ${Math.floor(Math.random() * 899) + 100} ${Math.floor(Math.random() * 899) + 100}`,
          email: `${randomName.toLowerCase().replace(' ', '.')}@example.com`
        },
        medicalProfile: {
          bloodType: ['O+', 'A+', 'B+', 'AB+'][Math.floor(Math.random() * 4)],
          allergies: ['Ninguna conocida', 'Alérgico a Penicilina'][Math.floor(Math.random() * 2)],
          conditions: ['Estable', 'Asmático'][Math.floor(Math.random() * 2)]
        },
        contacts: [
          { name: 'Familiar de Contacto', phone: '911-TEST' }
        ],
        timestamp: new Date().toISOString()
      };

      try {
        webSocketService.sendMessage(mockEmergencyData);
      } catch (err) {
        console.error('Error enviando simulación:', err);
      }
    }, 3000);

    setIsDropdownOpen(false);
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
          className={`fixed top-16 right-6 w-[450px] backdrop-blur-3xl rounded-2xl shadow-2xl border overflow-hidden animate-fade-in notification-portal-dropdown ${isDarkMode ? 'bg-slate-900/70 border-white/10' : 'bg-white/90 border-slate-200/60'}`}
          style={{ zIndex: 9999999 }}
        >
          {/* Header del dropdown con TABS */}
          <div className={`${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50/70 border-slate-200/50'} border-b shrink-0`}>
            <div className="flex px-1">
              <button
                onClick={() => setActiveTab('alerts')}
                className={`flex-1 py-4 text-sm font-bold transition-all border-b-2 flex items-center justify-center space-x-2
                  ${activeTab === 'alerts'
                    ? 'border-blue-500 text-blue-500'
                    : 'border-transparent text-slate-500 hover:text-slate-300'}`}
              >
                <span>📋</span>
                <span>Notificaciones</span>
                {history.length > 0 && (
                  <span className="bg-blue-500 text-white text-[10px] px-1.5 py-0.5 rounded-full ml-1">
                    {history.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('settings')}
                className={`flex-1 py-4 text-sm font-bold transition-all border-b-2 flex items-center justify-center space-x-2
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
          <div className="max-h-[350px] overflow-y-auto custom-scrollbar bg-transparent">
            {activeTab === 'alerts' ? (
              /* LISTA DE ALERTAS */
              <div className="p-3 space-y-3">

                {history.length === 0 ? (
                  <div className="py-20 text-center">
                    <div className="text-4xl mb-4 opacity-10 grayscale">🔔</div>
                    <p className={`text-xs font-bold uppercase tracking-widest ${isDarkMode ? 'text-slate-600' : 'text-slate-400'}`}>Sin registros de eventos</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {history.map(toast => (
                      <div
                        key={toast.id}
                        onClick={() => {
                          if (toast.emergency?.id) {
                            setFocusedEmergencyId(toast.emergency.id);
                            setIsDropdownOpen(false);
                          }
                        }}
                        className={`group relative flex items-stretch border rounded-xl transition-all overflow-hidden cursor-pointer shadow-sm
                          ${toast.type === 'emergency'
                            ? (isDarkMode ? 'bg-red-500/[0.06] border-red-500/30 hover:bg-red-500/[0.1] hover:border-red-500/50' : 'bg-red-50 border-red-200 hover:bg-red-100/70')
                            : toast.type === 'attending'
                              ? (isDarkMode ? 'bg-orange-500/[0.06] border-orange-500/30 hover:bg-orange-500/[0.1] hover:border-orange-500/50' : 'bg-orange-50 border-orange-200 hover:bg-orange-100/70')
                              : toast.type === 'resolved'
                                ? (isDarkMode ? 'bg-green-500/[0.06] border-green-500/30 hover:bg-green-500/[0.1] hover:border-green-500/50' : 'bg-green-50 border-green-200 hover:bg-green-100/70')
                                : toast.type === 'cancelled'
                                  ? (isDarkMode ? 'bg-slate-500/[0.06] border-slate-500/30 hover:bg-slate-500/[0.1] hover:border-slate-500/50' : 'bg-slate-50 border-slate-200 hover:bg-slate-100/70')
                                  : (isDarkMode ? 'bg-white/[0.03] border-white/10 hover:bg-white/[0.06] hover:border-white/20' : 'bg-white border-slate-200 hover:bg-slate-50')}`}
                      >

                        <div className="flex-1 p-3 min-w-0 text-sm">
                          <div className="flex justify-between items-start gap-3 mb-2">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded border ${isDarkMode ? 'bg-white/10 text-white border-white/10' : 'bg-slate-200 text-slate-700 border-slate-300'}`}>
                                {toast.emergency?.id ? toast.emergency.id.split('_').pop()?.substring(0, 8).toUpperCase() : 'SYS'}
                              </span>
                              <h4 className={`text-[11px] font-black uppercase tracking-tight truncate 
                                ${toast.type === 'emergency' ? 'text-red-500' :
                                  toast.type === 'attending' ? 'text-orange-500' :
                                    toast.type === 'resolved' ? 'text-green-500' :
                                      toast.type === 'cancelled' ? 'text-slate-500' :
                                        (isDarkMode ? 'text-white' : 'text-slate-900')}`}>
                                {toast.title}
                              </h4>
                            </div>
                            <span className="text-[10px] font-mono font-bold text-slate-500 shrink-0 bg-slate-500/10 px-1.5 py-0.5 rounded">
                              {new Date(toast.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <div className={`text-xs leading-relaxed font-medium ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                            {toast.message}
                          </div>
                        </div>

                        {/* Hover Glow Effect */}
                        <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"></div>
                      </div>
                    ))}
                  </div>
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

                {/* Bypass Firebase */}
                <div className={`border-t ${classes.borderPrimary} pt-4`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className={`font-medium ${classes.textPrimary} flex items-center space-x-2`}>
                        <span>☁️</span>
                        <span>Independiente de Firebase</span>
                      </div>
                      <div className={`text-sm ${classes.textSecondary} ml-6 text-xs`}>Usar solo SQLite local</div>
                    </div>
                    <button
                      onClick={handleBypassToggle}
                      disabled={isLoadingSettings}
                      className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${bypassFirebase ? 'bg-red-500' : (isDarkMode ? 'bg-gray-600' : 'bg-gray-300')} ${isLoadingSettings ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${bypassFirebase ? 'translate-x-5.5' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>

                {/* Separador */}
                <div className={`border-t ${classes.borderPrimary} pt-4`}>
                  {/* Botón de Prueba */}
                  <button
                    onClick={testNotification}
                    className={`w-full ${isDarkMode ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-500 hover:bg-blue-600'} text-white px-4 py-2.5 rounded-xl transition-all text-xs font-bold flex items-center justify-center space-x-2 active:scale-95`}
                  >
                    <span>🚨</span>
                    <span>Simular Alerta Móvil</span>
                  </button>
                </div>

                {/* Estado de Permisos y Botón de Activación */}
                <div className={`border-t ${classes.borderPrimary} pt-4 flex flex-col items-center gap-3`}>
                  <div className={`text-[10px] ${classes.textSecondary} text-center opacity-60`}>
                    Estado del Navegador: {Notification.permission === 'granted' ? '✅ Concedido' : Notification.permission === 'denied' ? '❌ Bloqueado' : '⚠️ Pendiente'}
                  </div>
                  
                  {Notification.permission !== 'granted' && (
                    <button
                      onClick={handleNotificationToggle}
                      className={`w-full py-2 rounded-lg text-[10px] font-black tracking-widest transition-all ${isDarkMode ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30 hover:bg-orange-500/30' : 'bg-orange-100 text-orange-700 border border-orange-200 hover:bg-orange-200'}`}
                    >
                      HABILITAR ALERTAS DE ESCRITORIO
                    </button>
                  )}
                  
                  <div className={`text-[9px] ${classes.textSecondary} text-center opacity-40 leading-tight italic`}>
                    * Necesario para ver alertas cuando el dashboard está minimizado.
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer del panel - Solo si hay historial y estamos en esa pestaña */}
          {activeTab === 'alerts' && history.length > 0 && (
            <div className={`p-3 border-t shrink-0 flex justify-center ${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-200/50'}`}>
              <button
                onClick={clearHistory}
                className={`text-[10px] font-bold uppercase tracking-widest px-6 py-2 rounded-lg border transition-all active:scale-95
                  ${isDarkMode
                    ? 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                    : 'bg-white hover:bg-slate-100 text-slate-500 border-slate-200 shadow-sm'}`}
              >
                Limpiar historial
              </button>
            </div>
          )}
        </div>,
        document.body
      )}
    </div>
  );
};

export default NotificationBell;
