import React, { useState, useEffect } from 'react';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeColors, getThemeClasses } from '../utils/themeUtils';
import { notificationService } from '../services/NotificationService';
import { useNotifications } from '../contexts/NotificationContext';
import { settingsService } from '../services/settingsService';

const NotificationSettings: React.FC = () => {
  const { isDarkMode } = useTheme();
  const { addToast } = useNotifications();
  const colors = getThemeColors(isDarkMode);
  const classes = getThemeClasses(isDarkMode);
  
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [isVisualEnabled, setIsVisualEnabled] = useState(true);
  const [isNotificationEnabled, setIsNotificationEnabled] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [bypassFirebase, setBypassFirebase] = useState(false);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);

  useEffect(() => {
    // Cargar configuración guardada
    const savedSound = localStorage.getItem('notification-sound-enabled');
    const savedVisual = localStorage.getItem('notification-visual-enabled');
    const savedNotification = localStorage.getItem('notification-browser-enabled');

    if (savedSound !== null) setIsSoundEnabled(savedSound === 'true');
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

  const handleBypassToggle = async () => {
    const newValue = !bypassFirebase;
    setBypassFirebase(newValue);
    try {
      await settingsService.updateSetting('bypass_firebase', newValue);
      addToast({
        type: 'info',
        title: newValue ? 'Bypass de Firebase Activado' : 'Bypass de Firebase Desactivado',
        message: newValue ? 'El dashboard usará datos locales (SQLite) para historial y analíticas.' : 'El dashboard volverá a consultar los datos desde Firebase.',
        emergency: undefined as any
      });
      // Opcional: recargar la página para que surta efecto completamente en todos los componentes
      setTimeout(() => window.location.reload(), 1500);
    } catch (error) {
      setBypassFirebase(!newValue);
      addToast({
        type: 'info',
        title: 'Error de Configuración',
        message: 'No se pudo guardar la preferencia de Bypass de Firebase.',
        emergency: undefined as any
      });
    }
  };

  const testNotification = async () => {
    addToast({
      type: 'emergency',
      title: '🧪 ALERTA DE PRUEBA',
      message: 'Esto es una simulación de alerta crítica para verificar la unificación de notificaciones.',
      emergency: {
        id: `TEST_${Math.floor(Math.random() * 9000) + 1000}`,
        triggerType: 'Botón de Pánico',
        status: 'active',
        timestamp: new Date().toISOString(),
        location: {
          latitude: -25.2965,
          longitude: -57.5794,
          address: { city: 'Asunción', neighborhood: 'Villa Morra', street: 'Avda. Mcal. López' }
        },
        userProfile: {
          fullName: 'Usuario de Prueba',
          email: 'test@emergency.com'
        }
      } as any
    });
  };

  return (
    <div className={`${classes.bgPrimary} rounded-lg shadow-lg p-4 border ${classes.borderPrimary}`}>
      <div 
        className="flex items-center justify-between cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <h3 className={`text-lg font-semibold ${classes.textPrimary}`}>
          🔔 Configuración de Notificaciones
        </h3>
        <span className={`${classes.textSecondary} text-xl`}>
          {isExpanded ? '−' : '+'}
        </span>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-4">
          {/* Sonido */}
          <div className="flex items-center justify-between">
            <div>
              <div className={`font-medium ${classes.textPrimary}`}>Sonido de Alerta</div>
              <div className={`text-sm ${classes.textSecondary}`}>Beep de emergencia</div>
            </div>
            <button
              onClick={handleSoundToggle}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                isSoundEnabled ? 'bg-red-500' : (isDarkMode ? 'bg-gray-600' : 'bg-gray-300')
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isSoundEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Flash Visual */}
          <div className="flex items-center justify-between">
            <div>
              <div className={`font-medium ${classes.textPrimary}`}>Flash Visual</div>
              <div className={`text-sm ${classes.textSecondary}`}>Parpadeo rojo en pantalla</div>
            </div>
            <button
              onClick={handleVisualToggle}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                isVisualEnabled ? 'bg-red-500' : (isDarkMode ? 'bg-gray-600' : 'bg-gray-300')
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isVisualEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Notificaciones del Navegador */}
          <div className="flex items-center justify-between">
            <div>
              <div className={`font-medium ${classes.textPrimary}`}>Notificaciones del Navegador</div>
              <div className={`text-sm ${classes.textSecondary}`}>Pop-up del sistema</div>
            </div>
            <button
              onClick={handleNotificationToggle}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                isNotificationEnabled ? 'bg-red-500' : (isDarkMode ? 'bg-gray-600' : 'bg-gray-300')
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  isNotificationEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Bypass Firebase */}
          <div className={`pt-4 border-t ${classes.borderPrimary}`}>
            <div className="flex items-center justify-between">
              <div>
                <div className={`font-medium ${classes.textPrimary}`}>Independiente de Firebase</div>
                <div className={`text-sm ${classes.textSecondary}`}>Usar solo base de datos local (SQLite)</div>
              </div>
              <button
                onClick={handleBypassToggle}
                disabled={isLoadingSettings}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  bypassFirebase ? 'bg-red-500' : (isDarkMode ? 'bg-gray-600' : 'bg-gray-300')
                } ${isLoadingSettings ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    bypassFirebase ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Botón de Prueba */}
          <div className={`pt-2 border-t ${classes.borderPrimary}`}>
            <button
              onClick={testNotification}
              className={`${isDarkMode ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-500 hover:bg-blue-600'} text-white px-4 py-2 rounded transition-colors text-sm`}
            >
              🧪 Probar Notificaciones
            </button>
          </div>

          {/* Estado de Permisos */}
          <div className={`text-xs ${classes.textSecondary}`}>
            {Notification.permission === 'granted' ? (
              <span className="text-green-500">✅ Permisos de notificación concedidos</span>
            ) : Notification.permission === 'denied' ? (
              <span className="text-red-500">❌ Permisos de notificación denegados</span>
            ) : (
              <span className="text-yellow-500">⚠️ Permisos de notificación pendientes</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationSettings;
