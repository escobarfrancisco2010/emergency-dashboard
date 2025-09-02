import React, { useState, useEffect, useRef } from 'react';
import ReactDOM from 'react-dom';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';
import { notificationService } from '../services/NotificationService';

const NotificationBell: React.FC = () => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);
  
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [isVisualEnabled, setIsVisualEnabled] = useState(true);
  const [isNotificationEnabled, setIsNotificationEnabled] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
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

  const testNotification = async () => {
    await notificationService.notifyNewEmergency({
      id: 'test-emergency',
      triggerType: 'test',
      status: 'active'
    });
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
        onClick={() => setIsDropdownOpen(!isDropdownOpen)}
        className={`relative p-3 rounded-xl ${isDarkMode ? 'bg-gray-700 hover:bg-gray-600' : 'bg-white/10 hover:bg-white/20'} transition-all duration-200 group`}
        title="Configuración de Notificaciones"
      >
        <div className="relative">
          {/* Icono de campanita */}
          <svg 
            className={`w-6 h-6 ${isDarkMode ? 'text-gray-300' : 'text-white'} group-hover:text-blue-400 transition-colors`}
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          
          {/* Indicador de estado */}
          {getNotificationStatus() > 0 && (
            <div className="absolute -top-1 -right-1 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white text-xs font-bold">{getNotificationStatus()}</span>
            </div>
          )}
        </div>
      </button>

      {/* Dropdown usando Portal */}
      {isDropdownOpen && ReactDOM.createPortal(
        <div 
          className={`fixed top-24 right-6 w-80 ${classes.bgPrimary} rounded-2xl shadow-2xl border ${classes.borderPrimary} overflow-hidden`}
          style={{ zIndex: 999999 }}
        >
          {/* Header del dropdown */}
          <div className={`${classes.bgSecondary} px-6 py-4 border-b ${classes.borderPrimary}`}>
            <h3 className={`text-lg font-semibold ${classes.textPrimary} flex items-center space-x-2`}>
              <span>🔔</span>
              <span>Configuración de Notificaciones</span>
            </h3>
          </div>

          {/* Contenido */}
          <div className="p-6 space-y-5">
            {/* Sonido */}
            <div className="flex items-center justify-between">
              <div>
                <div className={`font-medium ${classes.textPrimary} flex items-center space-x-2`}>
                  <span>🔊</span>
                  <span>Sonido de Alerta</span>
                </div>
                <div className={`text-sm ${classes.textSecondary} ml-6`}>Beep de emergencia</div>
              </div>
              <button
                onClick={handleSoundToggle}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  isSoundEnabled ? 'bg-blue-500' : (isDarkMode ? 'bg-gray-600' : 'bg-gray-300')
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
                <div className={`font-medium ${classes.textPrimary} flex items-center space-x-2`}>
                  <span>⚡</span>
                  <span>Flash Visual</span>
                </div>
                <div className={`text-sm ${classes.textSecondary} ml-6`}>Parpadeo rojo en pantalla</div>
              </div>
              <button
                onClick={handleVisualToggle}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  isVisualEnabled ? 'bg-blue-500' : (isDarkMode ? 'bg-gray-600' : 'bg-gray-300')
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
                <div className={`font-medium ${classes.textPrimary} flex items-center space-x-2`}>
                  <span>💻</span>
                  <span>Notificaciones del Navegador</span>
                </div>
                <div className={`text-sm ${classes.textSecondary} ml-6`}>Pop-up del sistema</div>
              </div>
              <button
                onClick={handleNotificationToggle}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  isNotificationEnabled ? 'bg-blue-500' : (isDarkMode ? 'bg-gray-600' : 'bg-gray-300')
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isNotificationEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Separador */}
            <div className={`border-t ${classes.borderPrimary} pt-4`}>
              {/* Botón de Prueba */}
              <button
                onClick={testNotification}
                className={`w-full ${isDarkMode ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-500 hover:bg-blue-600'} text-white px-4 py-3 rounded-lg transition-colors text-sm font-medium flex items-center justify-center space-x-2 hover:scale-105 transform duration-200`}
              >
                <span>🧪</span>
                <span>Probar Notificaciones</span>
              </button>
            </div>

            {/* Estado de Permisos */}
            <div className={`text-xs ${classes.textSecondary} text-center`}>
              {Notification.permission === 'granted' ? (
                <span className="text-green-400 flex items-center justify-center space-x-1">
                  <span>✅</span>
                  <span>Permisos de notificación concedidos</span>
                </span>
              ) : Notification.permission === 'denied' ? (
                <span className="text-red-400 flex items-center justify-center space-x-1">
                  <span>❌</span>
                  <span>Permisos de notificación denegados</span>
                </span>
              ) : (
                <span className="text-yellow-400 flex items-center justify-center space-x-1">
                  <span>⚠️</span>
                  <span>Permisos de notificación pendientes</span>
                </span>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};

export default NotificationBell;
