import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { useTheme } from '../contexts/ThemeContext';
import { parseDate } from '../utils/dateUtils';
import { getThemeClasses } from '../utils/themeUtils';
import { notificationService } from '../services/NotificationService';
import { useNotifications } from '../contexts/NotificationContext';
import { webSocketService } from '../services/WebSocketService';
import { settingsService } from '../services/settingsService';
import { useUser } from '../contexts/UserContext';

const BellIcon = () => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
  </svg>
);

const SettingsIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

const HistoryIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const VolumeIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M12 8V7l-3 3H6v4h3l3 3v-1" />
  </svg>
);

const FlashIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
  </svg>
);

const CloudIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
  </svg>
);

const MailIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);
interface NotificationBellProps {
  hideTrigger?: boolean;
}

const NotificationBell: React.FC<NotificationBellProps> = ({ hideTrigger = false }) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const [isVisualEnabled, setIsVisualEnabled] = useState(true);
  const [isNotificationEnabled, setIsNotificationEnabled] = useState(true);
  const [isEmailEnabled, setIsEmailEnabled] = useState(false);
  const [bypassFirebase, setBypassFirebase] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { currentUser } = useUser();
  const [testEmailRecipient, setTestEmailRecipient] = useState(currentUser?.email || 'escobarfrancisco2010@gmail.com');
  const {
    unreadCount, markAllAsRead, addToast, history, clearHistory,
    setFocusedEmergencyId, isSoundEnabled, setIsSoundEnabled,
    isHistoryOpen, setIsHistoryOpen, activeTab, setActiveTab
  } = useNotifications();

  useEffect(() => {
    // Cargar configuración guardada
    const savedVisual = localStorage.getItem('notification-visual-enabled');
    const savedNotification = localStorage.getItem('notification-browser-enabled');
    const savedEmail = localStorage.getItem('notification-email-enabled');

    if (savedVisual !== null) setIsVisualEnabled(savedVisual === 'true');
    if (savedNotification !== null) setIsNotificationEnabled(savedNotification === 'true');
    if (savedEmail !== null) setIsEmailEnabled(savedEmail === 'true');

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
        setIsHistoryOpen(false);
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
      if (permission === 'denied') {
        addToast({
          type: 'error',
          title: 'BLOQUEADO POR EL NAVEGADOR',
          message: 'Has bloqueado las notificaciones. Para habilitarlas, haz clic en el candado junto a la URL y selecciona "Permitir" en Notificaciones.'
        });
        return;
      }
    }
    
    const newValue = !isNotificationEnabled;
    setIsNotificationEnabled(newValue);
    notificationService.setNotificationEnabled(newValue);
    localStorage.setItem('notification-browser-enabled', newValue.toString());
  };

  const handleEmailToggle = () => {
    const newValue = !isEmailEnabled;
    setIsEmailEnabled(newValue);
    localStorage.setItem('notification-email-enabled', newValue.toString());
    
    addToast({
      type: 'success',
      title: newValue ? 'E-mails Activados' : 'E-mails Desactivados',
      message: newValue ? 'Recibirás alertas críticas por correo electrónico.' : 'Ya no recibirás alertas por correo.'
    });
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

    setIsHistoryOpen(false);
  };

  const handleTestEmail = async () => {
    if (!testEmailRecipient || !testEmailRecipient.includes('@')) {
      addToast({
        type: 'error',
        title: 'ERROR DE FORMATO',
        message: 'Por favor, introduce un correo electrónico de destino válido.'
      });
      return;
    }

    setIsSendingEmail(true);
    addToast({
      type: 'info',
      title: '📧 SOLICITUD DE PRUEBA',
      message: `Enviando email premium a ${testEmailRecipient}...`
    });
    
    try {
      const response = await fetch('https://us-central1-emergency-response-syste-55da1.cloudfunctions.net/sendCustomPasswordReset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          data: {
            email: testEmailRecipient
          }
        })
      });

      const data = await response.json();

      if (response.ok) {
        addToast({
          type: 'success',
          title: 'EMAIL ENVIADO',
          message: 'La Cloud Function ha procesado el envío. Revisa tu bandeja de entrada.'
        });
      } else {
        // Mejorar el mensaje de error si es un fallo de Auth (usuario no encontrado)
        const errorMsg = data.error?.message || '';
        const isUserNotFound = errorMsg.includes('INTERNAL ASSERT FAILED') || errorMsg.includes('found') || errorMsg.includes('exist');
        
        throw new Error(isUserNotFound 
          ? 'El correo ingresado no está registrado en Firebase Authentication. La función no puede generar un link para este usuario.' 
          : (data.error?.message || 'Error en el servidor de Firebase'));
      }
    } catch (error: any) {
      console.error('Error enviando email:', error);
      addToast({
        type: 'error',
        title: 'FALLO EN EL ENVÍO',
        message: error.message || 'No se pudo contactar con la Cloud Function de Firebase.'
      });
    } finally {
      setIsSendingEmail(false);
    }
  };

  if (hideTrigger && !isHistoryOpen) return null;

  const handleToggleOpen = () => {
    if (!isHistoryOpen) markAllAsRead();
    setIsHistoryOpen(!isHistoryOpen);
  };

  return (
    <div className="relative" ref={dropdownRef} style={{ zIndex: 999998 }}>
      {!hideTrigger && (
        <button
          onClick={handleToggleOpen}
          className={`relative p-3 rounded-xl transition-all duration-300 group backdrop-blur-sm ${isDarkMode
            ? 'bg-white/5 hover:bg-white/10 border border-white/10'
            : 'bg-white/40 hover:bg-white/60 border border-slate-200/50'
            }`}
          title="Notificaciones y Ajustes"
        >
          <div className="relative">
            <BellIcon />
            {unreadCount > 0 && (
              <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center animate-bounce shadow-lg shadow-red-500/50">
                <span className="text-white text-[10px] font-bold">{unreadCount}</span>
              </div>
            )}
          </div>
        </button>
      )}

      {/* Dropdown usando Portal */}
      {isHistoryOpen && ReactDOM.createPortal(
        <div
          className={`fixed top-20 right-6 w-[450px] rounded-3xl shadow-2x-strong border overflow-hidden animate-in fade-in zoom-in duration-300 notification-portal-dropdown ${isDarkMode ? 'bg-[#020617] border-white/10' : 'bg-white border-slate-200'}`}
          style={{ zIndex: 9999999 }}
        >
          {/* Header del dropdown - Dinámico y sin tabs */}
          <div className={`${isDarkMode ? 'bg-white/[0.04] border-white/5' : 'bg-slate-50 border-slate-200'} border-b shrink-0 px-6 py-4 flex items-center justify-between`}>
            <div className="flex items-center space-x-3">
              <div className={`${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                {activeTab === 'alerts' ? <HistoryIcon /> : <SettingsIcon />}
              </div>
              <h3 className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-white/90' : 'text-slate-900'}`}>
                {activeTab === 'alerts' ? 'Registros de Actividad' : 'Configuración de Sistema'}
              </h3>
            </div>
            {activeTab === 'alerts' && history.length > 0 && (
              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${isDarkMode ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                {history.length}
              </span>
            )}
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
                            setIsHistoryOpen(false);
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
                              {parseDate(toast.timestamp).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })}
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
              /* CONFIGURACIÓN PREMIUM */
              <div className="p-5 space-y-5">
                {/* Sección: Alerta de Sistema */}
                <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-200'} space-y-4`}>
                  <h3 className={`text-[8px] font-black uppercase tracking-[0.3em] opacity-40 mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Sistema de Alerta</h3>
                  
                  {/* Sonido */}
                  <div className="flex items-center justify-between group">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-white/5 text-white/60' : 'bg-white text-slate-400 border shadow-sm'}`}>
                        <VolumeIcon />
                      </div>
                      <div>
                        <div className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/90' : 'text-slate-900'}`}>Sonido de Alerta</div>
                        <div className={`text-[9px] font-medium opacity-40 ${isDarkMode ? 'text-white' : 'text-slate-600'}`}>Beep de emergencia activo</div>
                      </div>
                    </div>
                    <button
                      onClick={handleSoundToggle}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-all duration-300 ${isSoundEnabled ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]' : 'bg-slate-700'}`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-all duration-300 shadow-sm ${isSoundEnabled ? 'translate-x-4.5' : 'translate-x-1'}`} />
                    </button>
                  </div>

                  {/* Flash Visual */}
                  <div className="flex items-center justify-between group">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-white/5 text-white/60' : 'bg-white text-slate-400 border shadow-sm'}`}>
                        <FlashIcon />
                      </div>
                      <div>
                        <div className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/90' : 'text-slate-900'}`}>Flash Visual</div>
                        <div className={`text-[9px] font-medium opacity-40 ${isDarkMode ? 'text-white' : 'text-slate-600'}`}>Parpadeo táctico en pantalla</div>
                      </div>
                    </div>
                    <button
                      onClick={handleVisualToggle}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-all duration-300 ${isVisualEnabled ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]' : 'bg-slate-700'}`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-all duration-300 shadow-sm ${isVisualEnabled ? 'translate-x-4.5' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>

                {/* Sección: Gestión de Datos */}
                <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-200'} space-y-4`}>
                  <h3 className={`text-[8px] font-black uppercase tracking-[0.3em] opacity-40 mb-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Control de Datos</h3>
                  
                  {/* Bypass Firebase */}
                  <div className="flex items-center justify-between group">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-white/5 text-white/60' : 'bg-white text-slate-400 border shadow-sm'}`}>
                        <CloudIcon />
                      </div>
                      <div>
                        <div className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/90' : 'text-slate-900'}`}>Offline Mode (SQLite)</div>
                        <div className={`text-[9px] font-medium opacity-40 ${isDarkMode ? 'text-white' : 'text-slate-600'}`}>Independiente de Firebase</div>
                      </div>
                    </div>
                    <button
                      onClick={handleBypassToggle}
                      disabled={isLoadingSettings}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-all duration-300 ${bypassFirebase ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.3)]' : 'bg-slate-700'} ${isLoadingSettings ? 'opacity-30 cursor-not-allowed' : ''}`}
                    >
                      <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-all duration-300 shadow-sm ${bypassFirebase ? 'translate-x-4.5' : 'translate-x-1'}`} />
                    </button>
                  </div>
                </div>

                {/* Sección: Comandos Técnicos */}
                <div className="space-y-4 pt-2">
                  <button
                    onClick={testNotification}
                    className={`w-full group relative overflow-hidden px-4 py-3 rounded-xl border transition-all duration-500 active:scale-95 ${
                      isDarkMode ? 'bg-white/5 border-white/10 hover:bg-blue-500/20 hover:border-blue-500/50' : 'bg-slate-100 border-slate-200 hover:bg-blue-50 hover:border-blue-300 shadow-sm'
                    }`}
                  >
                    <div className="relative z-10 flex items-center justify-center space-x-3">
                      <svg className={`w-4 h-4 transition-colors ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                      </svg>
                      <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-white/90' : 'text-slate-900 group-hover:text-blue-700'}`}>Test System Alert</span>
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-r from-blue-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>

                  {/* Estado de Permisos */}
                  <div className={`flex flex-col items-center gap-3 p-4 rounded-xl border border-dashed transition-colors ${isDarkMode ? 'bg-white/[0.01] border-white/5' : 'bg-slate-50/50 border-slate-200'}`}>
                    <div className="flex items-center gap-2">
                      <div className={`w-1.5 h-1.5 rounded-full ${Notification.permission === 'granted' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-amber-500'}`} />
                      <span className={`text-[9px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>
                        Navegador: {Notification.permission === 'granted' ? 'Operacional' : 'Restringido'}
                      </span>
                    </div>
                    
                    {Notification.permission !== 'granted' && (
                      <button
                        onClick={handleNotificationToggle}
                        className={`w-full py-2.5 rounded-lg text-[9px] font-black tracking-[0.2em] uppercase transition-all border ${
                          isDarkMode ? 'bg-orange-500/10 text-orange-400 border-orange-500/20 hover:bg-orange-500/20' : 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
                        }`}
                      >
                        Habilitar Escritorio
                      </button>
                    )}
                    
                    <p className={`text-[8px] font-medium text-center opacity-30 leading-tight italic px-4 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      * Requerido para alertas críticas en segundo plano
                    </p>
                  </div>

                  {/* Acciones de Prueba de Email */}
                  <div className="space-y-4 pt-2">
                    <button
                      onClick={handleTestEmail}
                      disabled={isSendingEmail}
                      className={`w-full group relative overflow-hidden px-4 py-3 rounded-xl border transition-all duration-500 active:scale-95 ${
                        isSendingEmail 
                          ? 'opacity-50 cursor-not-allowed bg-indigo-500/10 border-indigo-500/30' 
                          : isDarkMode ? 'bg-white/5 border-white/10 hover:bg-indigo-500/20 hover:border-indigo-500/50' : 'bg-slate-100 border-slate-200 hover:bg-indigo-50 hover:border-indigo-300 shadow-sm'
                      }`}
                    >
                      <div className="relative z-10 flex items-center justify-center space-x-3">
                        {isSendingEmail ? (
                          <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <svg className={`w-4 h-4 transition-colors ${isDarkMode ? 'text-indigo-400' : 'text-indigo-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                        )}
                        <span className={`text-[10px] font-black uppercase tracking-[0.2em] ${isDarkMode ? 'text-white/90' : 'text-slate-900 group-hover:text-indigo-700'}`}>
                          {isSendingEmail ? 'Enviando Alerta...' : 'Test Email Template'}
                        </span>
                      </div>
                      {!isSendingEmail && <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />}
                    </button>
                  </div>

                  {/* Configuración de Email */}
                  <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-white/[0.02] border-white/5' : 'bg-slate-50 border-slate-200'} space-y-4`}>
                    <div className="flex items-center justify-between mb-2">
                       <h3 className={`text-[8px] font-black uppercase tracking-[0.3em] opacity-40 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Notificaciones Externas</h3>
                       <div className={`text-[8px] font-bold px-1.5 py-0.5 rounded ${isDarkMode ? 'bg-indigo-500/20 text-indigo-400' : 'bg-indigo-50 text-indigo-700'} border border-indigo-500/30 animate-pulse`}>Plantilla Premium</div>
                    </div>
                    
                    {/* Input de Email de Destino (Para Pruebas) */}
                    <div className="space-y-1.5">
                      <label className={`text-[9px] font-black uppercase tracking-widest opacity-60 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Email de Destino (Prueba)</label>
                      <input 
                        type="email"
                        value={testEmailRecipient}
                        onChange={(e) => setTestEmailRecipient(e.target.value)}
                        placeholder="ejemplo@correo.com"
                        className={`w-full px-3 py-2 rounded-lg text-xs font-medium border outline-none transition-all ${
                          isDarkMode 
                            ? 'bg-black/40 border-white/10 text-white focus:border-indigo-500/50' 
                            : 'bg-white border-slate-200 text-slate-900 focus:border-indigo-400'
                        }`}
                      />
                      <p className={`text-[8px] opacity-40 italic ${isDarkMode ? 'text-white' : 'text-slate-600'}`}>* Debe existir en Firebase Auth para generar el link</p>
                    </div>

                    <div className="flex items-center justify-between group pt-1">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-white/5 text-white/60' : 'bg-white text-slate-400 border shadow-sm'}`}>
                          <MailIcon />
                        </div>
                        <div>
                          <div className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/90' : 'text-slate-900'}`}>Alertas por Email</div>
                          <div className={`text-[9px] font-medium opacity-40 ${isDarkMode ? 'text-white' : 'text-slate-600'}`}>Activar envío automático</div>
                        </div>
                      </div>
                      <button
                        onClick={handleEmailToggle}
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-all duration-300 ${isEmailEnabled ? 'bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.3)]' : 'bg-slate-700'}`}
                      >
                        <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-all duration-300 shadow-sm ${isEmailEnabled ? 'translate-x-4.5' : 'translate-x-1'}`} />
                      </button>
                    </div>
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
