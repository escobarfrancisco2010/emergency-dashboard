import React, { useState, useEffect } from 'react';
import { Emergency } from '../services/WebSocketService';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';

// Fix para los iconos de Leaflet en React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Componente para manejar el cambio de vista del mapa
const MapCenterer: React.FC<{ coords: [number, number] }> = ({ coords }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(coords, 16);
  }, [coords, map]);
  return null;
};

interface EmergencyDetailsModalProps {
  emergency: Emergency | null;
  isOpen: boolean;
  onClose: () => void;
  onAction?: (action: string, data?: any) => void;
}

const EmergencyDetailsModal: React.FC<EmergencyDetailsModalProps> = ({
  emergency: incomingEmergency,
  isOpen,
  onClose,
  onAction
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const [showAnimation, setShowAnimation] = useState(false);
  const [notes, setNotes] = useState('');
  const [isMapExpanded, setIsMapExpanded] = useState(false);

  // Safe internal state for emergency during exit animation
  const [activeEmergency, setActiveEmergency] = useState<Emergency | null>(null);

  useEffect(() => {
    if (incomingEmergency) {
      setActiveEmergency(incomingEmergency);
    }
  }, [incomingEmergency]);

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (isOpen) {
      setNotes(''); // Clear notes when opening
      timeoutId = setTimeout(() => setShowAnimation(true), 50);
    } else {
      setShowAnimation(false);
    }
    return () => clearTimeout(timeoutId);
  }, [isOpen]);

  const calculateDuration = (start: string, end?: string) => {
    if (!start) return '--';
    const startTime = new Date(start).getTime();
    const endTime = end ? new Date(end).getTime() : new Date().getTime();
    const diff = Math.max(0, endTime - startTime);

    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);

    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  const [currentDuration, setCurrentDuration] = useState('--');

  useEffect(() => {
    if (activeEmergency && (activeEmergency.status === 'active' || activeEmergency.status === 'attending')) {
      const interval = setInterval(() => {
        setCurrentDuration(calculateDuration(activeEmergency.activatedAt));
      }, 1000);
      return () => clearInterval(interval);
    } else if (activeEmergency) {
      setCurrentDuration(calculateDuration(activeEmergency.activatedAt, activeEmergency.resolvedAt || activeEmergency.cancelledAt));
    }
  }, [activeEmergency]);

  if (!activeEmergency) {
    return null;
  }

  // Use the active emergency for all properties
  const emergency = activeEmergency;

  const formatTime = (timestamp: string) => {
    if (!timestamp) return '--';
    return new Date(timestamp).toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-red-500';
      case 'attending': return 'text-orange-500';
      case 'resolved': return 'text-green-500';
      case 'cancelled': return 'text-gray-500';
      default: return 'text-gray-500';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return '🚨';
      case 'attending': return '👨‍🚒';
      case 'resolved': return '✅';
      case 'cancelled': return '❌';
      default: return '❓';
    }
  };

  return (
    <div
      className={`!m-0 !p-0 fixed inset-0 z-[1060] overflow-hidden flex justify-end transition-opacity ease-in-out ${showAnimation && isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
      style={{ transitionDuration: '1200ms' }}
    >
      {/* Backdrop — respeta el sidebar */}
      <div
        className={`absolute inset-0 bg-black/70 backdrop-blur-md transition-opacity ${showAnimation && isOpen ? 'opacity-100' : 'opacity-0'}`}
        style={{ transitionDuration: '1000ms' }}
        onClick={onClose}
      />

      {/* Panel Lateral */}
      <div
        className={`relative h-full shadow-2xl flex flex-col transform transition-transform ease-[cubic-bezier(0.22,1,0.36,1)] border-l
          ${isDarkMode ? 'bg-slate-950 border-blue-500/10' : 'bg-white border-blue-200/50'}
          ${showAnimation && isOpen ? 'translate-x-0' : 'translate-x-full'}`}
        style={{
          width: '33.33vw',
          transitionDuration: '1200ms'
        }}
      >
        <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col bg-transparent">
          {/* Header Ghost Glass Ultra-Fino */}
          <div className={`sticky top-0 z-[1070] flex justify-between items-center px-8 py-4 border-b transition-all duration-300 ${isDarkMode ? 'bg-slate-900/5 border-white/5' : 'bg-white/5 border-slate-200/20'} backdrop-blur-[100px]`}>
            <div className="flex items-center space-x-6">
              <div className="flex flex-col">
                <h1 className={`text-lg font-bold tracking-tight ${isDarkMode ? 'text-white/90' : 'text-slate-900'}`}>
                  Detalle de la Emergencia <span className={`font-mono text-base opacity-20 ml-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>#{emergency.id.split('_')[1]}</span>
                </h1>
                <div className="flex items-center space-x-4 mt-0.5">
                  <span className={`flex items-center text-[9px] font-bold uppercase tracking-[0.3em] ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>
                    <span className="w-1 h-1 rounded-full bg-blue-500/50 mr-2"></span>
                    ID_OP: {emergency.assignedOperator || 'SEC_01'}
                  </span>
                  <div className={`text-[9px] font-mono px-2 py-0.5 rounded-md border ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/5' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                    T+ {currentDuration}
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={onClose}
              className={`rounded-xl w-10 h-10 flex items-center justify-center transition-all ${isDarkMode ? 'text-slate-400 hover:bg-white/10 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'} active:scale-90`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="p-6 flex flex-col gap-8 flex-1">
            {/* Compact State Info - Technical Monochromatic */}
            <div className={`${isDarkMode ? 'bg-blue-950/20 border-blue-500/10' : 'bg-slate-50 border-slate-200'} rounded-xl border overflow-hidden`}>
              <div className="p-4 flex flex-col gap-4">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg border ${emergency.status === 'active' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                      'bg-white/5 text-slate-400 border-white/5'
                    }`}>
                    {getStatusIcon(emergency.status)}
                  </div>
                  <div>
                    <div className={`text-[8px] uppercase tracking-widest font-bold opacity-40 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Estatus</div>
                    <div className={`text-sm font-bold ${isDarkMode ? 'text-white/90' : 'text-slate-900'} uppercase tracking-tight`}>
                      {
                        ({
                          'active': 'Alerta Activa',
                          'attending': 'En Proceso',
                          'resolved': 'Resuelta',
                          'cancelled': 'Anulada'
                        } as Record<string, string>)[emergency.status] || 'DESCONOCIDO'
                      }
                    </div>
                  </div>
                </div>

                <div className={`grid grid-cols-2 gap-x-4 gap-y-3 pt-3 border-t ${isDarkMode ? 'border-white/5' : 'border-slate-200'}`}>
                  <div>
                    <span className={`text-[7px] uppercase tracking-[0.2em] font-bold opacity-30 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Canal</span>
                    <div className={`font-medium text-[10px] ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>{emergency.triggerType}</div>
                  </div>
                  <div>
                    <span className={`text-[7px] uppercase tracking-[0.2em] font-bold opacity-30 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Apertura</span>
                    <div className={`font-mono text-[9px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{formatTime(emergency.activatedAt)}</div>
                  </div>
                  <div>
                    <span className={`text-[7px] uppercase tracking-[0.2em] font-bold opacity-30 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Última Ubic.</span>
                    <div className={`font-mono text-[9px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{formatTime(emergency.lastLocationUpdate)}</div>
                  </div>
                  {emergency.status !== 'active' && (
                    <div>
                      <span className={`text-[7px] uppercase tracking-[0.2em] font-bold opacity-30 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Cierre</span>
                      <div className={`font-mono text-[9px] ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`}>{formatTime(emergency.resolvedAt || emergency.cancelledAt || '')}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Ubicación Geográfica - Sobrio y Desplegable */}
            {emergency.location && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b pb-3 border-zinc-100 dark:border-zinc-800">
                  <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-zinc-500' : 'text-zinc-500'}`}>
                    <span className="mr-2 opacity-50">📍</span> Ubicación de la Emergencia
                  </h3>
                  <button
                    onClick={() => setIsMapExpanded(!isMapExpanded)}
                    className={`text-[10px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full transition-all border ${isMapExpanded
                      ? 'bg-zinc-900 text-white border-zinc-800'
                      : (isDarkMode ? 'bg-zinc-800 text-zinc-300 border-zinc-700' : 'bg-zinc-100 text-zinc-600 border-zinc-200')
                      } hover:scale-105 active:scale-95 shadow-sm`}
                  >
                    {isMapExpanded ? 'Ocultar Mapa' : 'Visualizar Mapa'}
                  </button>
                </div>

                <div className="flex flex-col gap-5">
                  {/* Mapa Desplegable */}
                  {isMapExpanded && (
                    <div className={`h-[320px] rounded-2xl overflow-hidden border ${isDarkMode ? 'border-zinc-800' : 'border-zinc-200'} shadow-inner relative z-10 animate-in fade-in slide-in-from-top-2 duration-300`}>
                      <MapContainer
                        center={[emergency.location.latitude, emergency.location.longitude]}
                        zoom={16}
                        scrollWheelZoom={false}
                        className="h-full w-full"
                      >
                        <TileLayer
                          url={isDarkMode
                            ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
                            : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png'
                          }
                        />
                        <Marker
                          position={[emergency.location.latitude, emergency.location.longitude]}
                          icon={L.divIcon({
                            html: `<div class="w-8 h-8 rounded-full border-2 border-white bg-zinc-900 shadow-xl flex items-center justify-center text-xs">⚫</div>`,
                            className: 'custom-div-icon',
                            iconSize: [32, 32],
                            iconAnchor: [16, 32]
                          })}
                        />
                        <MapCenterer coords={[emergency.location.latitude, emergency.location.longitude]} />
                      </MapContainer>
                    </div>
                  )}

                  {/* Datos de Ubicación Monocromáticos */}
                  <div className={`${isDarkMode ? 'bg-zinc-900/40 border-zinc-800' : 'bg-zinc-50/30 border-zinc-100'} p-7 rounded-2xl border`}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-6">
                        <div className="grid grid-cols-2 gap-6">
                          <div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-zinc-600' : 'text-zinc-400'}`}>Latitud</span>
                            <div className={`font-mono text-base font-bold ${isDarkMode ? 'text-zinc-300' : 'text-zinc-700'}`}>{emergency.location.latitude.toFixed(6)}</div>
                          </div>
                          <div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-zinc-600' : 'text-zinc-400'}`}>Longitud</span>
                            <div className={`font-mono text-base font-bold ${isDarkMode ? 'text-zinc-300' : 'text-zinc-700'}`}>{emergency.location.longitude.toFixed(6)}</div>
                          </div>
                        </div>
                        <div>
                          <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-zinc-600' : 'text-zinc-400'}`}>Punto de Referencia</span>
                          <div className={`text-base mt-2 leading-relaxed font-medium ${isDarkMode ? 'text-zinc-100' : 'text-zinc-800'}`}>
                            {typeof emergency.location.address === 'string'
                              ? emergency.location.address
                              : (emergency.location.address?.fullAddress || 'N/A')}
                          </div>
                        </div>
                      </div>

                      <div className={`md:border-l md:pl-8 ${isDarkMode ? 'border-zinc-800' : 'border-zinc-100'} space-y-6`}>
                        <div className="grid grid-cols-2 gap-5">
                          <div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-zinc-600' : 'text-zinc-400'}`}>Ciudad</span>
                            <div className={`text-sm font-bold ${isDarkMode ? 'text-zinc-300' : 'text-zinc-700'}`}>
                              {typeof emergency.location.address === 'object' && emergency.location.address !== null
                                ? (emergency.location.address.city || 'Desconocida')
                                : 'N/A'}
                            </div>
                          </div>
                          <div>
                            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-zinc-600' : 'text-zinc-400'}`}>Zona / Barrio</span>
                            <div className={`text-sm font-bold ${isDarkMode ? 'text-zinc-300' : 'text-zinc-700'}`}>
                              {typeof emergency.location.address === 'object' && emergency.location.address !== null
                                ? (emergency.location.address.neighborhood || 'N/A')
                                : 'N/A'}
                            </div>
                          </div>
                        </div>
                        <div>
                          <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-zinc-600' : 'text-zinc-400'}`}>Módulo de Activación</span>
                          <div className={`text-xs font-bold mt-2 inline-flex items-center px-3 py-1 rounded-full ${isDarkMode ? 'bg-zinc-800 text-zinc-400' : 'bg-zinc-100 text-zinc-600'}`}>
                            Dispositivo Móvil (Trig: {emergency.triggerType})
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Perfil del Usuario - Estilo Técnico Monocromático */}
            {emergency.userProfile && Object.keys(emergency.userProfile).length > 0 && (
              <div className="flex flex-col gap-4">
                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-zinc-500' : 'text-zinc-500'} mb-2`}>
                  <span className="mr-2 opacity-50">👤</span> Registro de Identidad
                </h3>

                <div className={`${isDarkMode ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white border-zinc-100'} p-8 rounded-2xl shadow-sm border flex flex-col gap-8`}>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
                    {/* Identificación */}
                    <div className="space-y-6">
                      <div className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-zinc-600' : 'text-zinc-400'}`}>Identificación Civil</div>
                      <div className="space-y-5">
                        <div>
                          <span className={`block text-[10px] font-bold uppercase ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Nombre Completo</span>
                          <span className={`text-lg font-bold ${isDarkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>{emergency.userProfile.firstName || emergency.userProfile.fullName || 'N/A'} {emergency.userProfile.lastName || ''}</span>
                        </div>
                        <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-zinc-800/40 border-zinc-700' : 'bg-zinc-100/50 border-zinc-200 shadow-sm'}`}>
                          <span className={`block text-[10px] font-bold uppercase ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Documento de Identidad (CI)</span>
                          <span className={`text-xl font-mono font-bold ${isDarkMode ? 'text-zinc-200' : 'text-zinc-800'}`}>{emergency.userProfile.documentNumber || 'N/A'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Columna 2: Contacto */}
                    <div className="space-y-5">
                      <div className={`text-xs font-bold uppercase tracking-widest ${isDarkMode ? 'text-zinc-500' : 'text-zinc-500'}`}> Canales de Contacto</div>
                      <div className="space-y-4">
                        <div>
                          <span className={`block text-xs font-bold uppercase ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Móvil Principal</span>
                          <span className={`text-lg font-mono font-bold ${isDarkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>{emergency.userProfile.phoneNumber || 'N/A'}</span>
                        </div>
                        <div>
                          <span className={`block text-xs font-bold uppercase ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Correo Electrónico</span>
                          <span className={`text-base font-bold ${isDarkMode ? 'text-zinc-200' : 'text-zinc-800'} break-all`}>{emergency.userProfile.email || 'N/A'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Hardware */}
                    <div className="space-y-6">
                      <div className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-zinc-600' : 'text-zinc-400'}`}>Telemetría Dispositivo</div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-zinc-800/40 border-zinc-700' : 'bg-zinc-100/50 border-zinc-200'}`}>
                          <span className={`block text-[10px] font-bold uppercase ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Batería</span>
                          <span className={`text-base font-bold ${isDarkMode ? 'text-zinc-200' : 'text-zinc-800'}`}>-- %</span>
                        </div>
                        <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-zinc-800/40 border-zinc-700' : 'bg-zinc-100/50 border-zinc-200'}`}>
                          <span className={`block text-[10px] font-bold uppercase ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Red</span>
                          <span className={`text-base font-bold ${isDarkMode ? 'text-zinc-200' : 'text-zinc-800'}`}>4G/LTE</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Contacto de Auxilio - Reducir color */}
                  {(emergency.userProfile.emergencyContactName || emergency.userProfile.emergencyContactPhone) && (
                    <div className={`p-6 rounded-2xl border ${isDarkMode ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white border-zinc-200'} flex flex-col md:flex-row md:items-center justify-between gap-6`}>
                      <div className="flex items-center space-x-5">
                        <span className="text-2xl opacity-40">🛡️</span>
                        <div>
                          <div className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-zinc-500' : 'text-zinc-500'}`}>Contacto de Auxilio Registrado</div>
                          <div className={`text-lg font-bold ${isDarkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>{emergency.userProfile.emergencyContactName}</div>
                        </div>
                      </div>
                      <div className={`px-8 py-3 rounded-xl text-xl font-mono font-bold border shadow-sm ${isDarkMode ? 'bg-zinc-900 text-white border-zinc-700' : 'bg-white text-zinc-900 border-zinc-200'}`}>
                        {emergency.userProfile.emergencyContactPhone}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Perfil Médico - Distribución Reforzada */}
            {emergency.medicalProfile && Object.keys(emergency.medicalProfile).length > 0 && (
              <div className="flex flex-col gap-4">
                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-zinc-500' : 'text-zinc-500'} mb-4`}>
                  <span className="mr-2 opacity-50">🏥</span> Historial y Perfil Médico
                </h3>
                <div className={`${isDarkMode ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white border-zinc-200'} p-7 rounded-2xl border flex flex-col gap-6 backdrop-blur-[2px] shadow-sm`}>

                  {/* Información Personal Médica */}
                  {(emergency.medicalProfile.fullName || emergency.medicalProfile.age) && (
                    <div>
                      <div className={`text-base font-semibold ${classes.textPrimary} mb-2`}>👤 Datos Personales:</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-base">
                        {emergency.medicalProfile.fullName && (
                          <div>
                            <span className={`font-medium ${classes.textSecondary}`}>Nombre Completo:</span>
                            <span className={`ml-2 ${classes.textPrimary}`}>{emergency.medicalProfile.fullName}</span>
                          </div>
                        )}
                        {emergency.medicalProfile.age && (
                          <div>
                            <span className={`font-medium ${classes.textSecondary}`}>Edad:</span>
                            <span className={`ml-2 ${classes.textPrimary}`}>{emergency.medicalProfile.age}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Información Médica Crítica */}
                  {(emergency.medicalProfile.bloodType || emergency.medicalProfile.allergies || emergency.medicalProfile.medicalConditions) && (
                    <div>
                      <div className={`text-base font-semibold ${classes.textPrimary} mb-2`}>🏥 Información Médica Crítica:</div>
                      <div className="flex flex-col gap-2">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-base">
                          {emergency.medicalProfile.bloodType && (
                            <div>
                              <span className={`font-medium ${classes.textSecondary}`}>Tipo de Sangre:</span>
                              <span className={`ml-2 font-semibold ${isDarkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>{emergency.medicalProfile.bloodType}</span>
                            </div>
                          )}
                          {emergency.medicalProfile.allergies && (
                            <div className="md:col-span-2">
                              <span className={`font-medium ${classes.textSecondary}`}>Alergias:</span>
                              <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-zinc-800/40 border-zinc-700 text-zinc-400' : 'bg-zinc-50 border-zinc-200 text-zinc-900'}`}>
                                {emergency.medicalProfile.allergies}
                              </div>
                            </div>
                          )}
                          {emergency.medicalProfile.medicalConditions && (
                            <div className="md:col-span-2">
                              <span className={`font-medium ${classes.textSecondary}`}>Condiciones Médicas:</span>
                              <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-zinc-800/40 border-zinc-700 text-zinc-400' : 'bg-zinc-50 border-zinc-200 text-zinc-900'}`}>
                                {emergency.medicalProfile.medicalConditions}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Medicamentos */}
                  {emergency.medicalProfile.medications && (
                    <div>
                      <div className={`text-base font-semibold ${classes.textPrimary} mb-2`}>💊 Medicamentos:</div>
                      <div className={`ml-2 p-2 rounded text-base ${isDarkMode ? 'bg-zinc-800/40' : 'bg-zinc-50'} border ${isDarkMode ? 'border-zinc-700' : 'border-zinc-200'}`}>
                        {emergency.medicalProfile.medications}
                      </div>
                    </div>
                  )}

                  {/* Información de Seguro y Doctor */}
                  {(emergency.medicalProfile.insuranceInfo || emergency.medicalProfile.doctorName || emergency.medicalProfile.doctorContact) && (
                    <div>
                      <div className={`text-base font-semibold ${classes.textPrimary} mb-2`}>🏥 Información de Seguro y Doctor:</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-base">
                        {emergency.medicalProfile.insuranceInfo && (
                          <div className="md:col-span-2">
                            <span className={`font-medium ${classes.textSecondary}`}>Seguro Médico:</span>
                            <span className={`ml-2 ${classes.textPrimary}`}>{emergency.medicalProfile.insuranceInfo}</span>
                          </div>
                        )}
                        {emergency.medicalProfile.doctorName && (
                          <div>
                            <span className={`font-medium ${classes.textSecondary}`}>Doctor:</span>
                            <span className={`ml-2 ${classes.textPrimary}`}>{emergency.medicalProfile.doctorName}</span>
                          </div>
                        )}
                        {emergency.medicalProfile.doctorContact && (
                          <div>
                            <span className={`font-medium ${classes.textSecondary}`}>Contacto Doctor:</span>
                            <span className={`ml-2 font-mono ${classes.textPrimary}`}>{emergency.medicalProfile.doctorContact}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Contacto de Emergencia Médico */}
                  {emergency.medicalProfile.emergencyContact && (
                    <div>
                      <div className={`text-base font-semibold ${classes.textPrimary} mb-2`}>🚨 Contacto de Emergencia Médico:</div>
                      <div className={`${isDarkMode ? 'bg-zinc-800/40' : 'bg-zinc-50'} p-3 rounded border ${isDarkMode ? 'border-zinc-700' : 'border-zinc-200'}`}>
                        <div className="text-base">
                          <span className={`font-medium ${classes.textSecondary}`}>Contacto:</span>
                          <span className={`ml-2 ${classes.textPrimary}`}>{emergency.medicalProfile.emergencyContact}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Notas Adicionales */}
                  {emergency.medicalProfile.additionalNotes && (
                    <div>
                      <div className={`text-base font-semibold ${classes.textPrimary} mb-2`}>📝 Notas Adicionales:</div>
                      <div className={`ml-2 p-2 rounded text-base ${isDarkMode ? 'bg-zinc-800/40' : 'bg-zinc-100'} border ${isDarkMode ? 'border-zinc-700' : 'border-zinc-300'}`}>
                        {emergency.medicalProfile.additionalNotes}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Contactos de Emergencia */}
            {(emergency.contacts && emergency.contacts.length > 0) || emergency.userProfile?.emergencyContactName || emergency.userProfile?.emergencyContactPhone ? (
              <div className="flex flex-col gap-4">
                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-zinc-500' : 'text-zinc-500'} mb-4`}>
                  <span className="mr-2 opacity-50">📱</span> Contactos de Emergencia
                </h3>
                <div className={`${isDarkMode ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white border-zinc-200'} p-7 rounded-xl border flex flex-col gap-4`}>



                  {/* Contacto de Emergencia del Perfil */}
                  {(emergency.userProfile?.emergencyContactName || emergency.userProfile?.emergencyContactPhone) && (
                    <div className={`${isDarkMode ? 'bg-zinc-50/5 border-zinc-200' : 'bg-white border-zinc-200'} p-3 rounded border`}>
                      <div className="text-base">
                        <div className={`font-semibold ${classes.textPrimary} mb-1`}>
                          🚨 {emergency.userProfile.emergencyContactName || 'Contacto de Emergencia'}
                        </div>
                        {emergency.userProfile.emergencyContactPhone && (
                          <div className={`text-base ${classes.textSecondary} font-mono`}>
                            📞 {emergency.userProfile.emergencyContactPhone}
                          </div>
                        )}
                        {!emergency.userProfile.emergencyContactPhone && (
                          <div className={`text-base ${classes.textTertiary} font-mono`}>
                            📞 Sin número de teléfono
                          </div>
                        )}
                        <div className={`text-xs ${classes.textTertiary} mt-1`}>
                          Configurado en perfil de usuario
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Contactos enviados por SMS - Solo mostrar si tienen teléfono válido */}
                  {emergency.contacts && emergency.contacts.length > 0 && emergency.contacts.some((contact: any) => contact.phone && contact.phone.trim() !== '') && (
                    <div>
                      <div className={`text-base font-semibold ${classes.textSecondary} mb-2`}>
                        📱 Contactos notificados por SMS:
                      </div>
                      {emergency.contacts
                        .filter((contact: any) => contact.phone && contact.phone.trim() !== '')
                        .map((contact: any, index: number) => (
                          <div key={index} className="mb-2 last:mb-0">
                            <div className={`font-semibold ${classes.textPrimary}`}>{contact.name || 'Sin nombre'}</div>
                            <div className={`text-base ${classes.textSecondary} font-mono`}>📞 {contact.phone}</div>
                            {contact.relationship && (
                              <div className={`text-xs ${classes.textTertiary}`}>{contact.relationship}</div>
                            )}
                          </div>
                        ))}
                    </div>
                  )}

                  {/* Mensaje cuando no hay contactos válidos de ninguno de los tipos */}
                  {(!emergency.contacts || emergency.contacts.filter((c: any) => c.phone && c.phone.trim() !== '').length === 0) && !emergency.userProfile?.emergencyContactName && !emergency.userProfile?.emergencyContactPhone && (
                    <div className="text-center py-4">
                      <div className={`text-base ${classes.textTertiary}`}>
                        No hay contactos de emergencia con teléfono válido
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : null}

            {/* Notas de Cierre */}
            {emergency.resolutionNotes && (
              <div className="flex flex-col gap-4">
                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-zinc-500' : 'text-zinc-500'} mb-4`}>
                  <span className="mr-2 opacity-50">📝</span> Notas de Cierre
                </h3>
                <div className={`${isDarkMode ? 'bg-zinc-800/40' : 'bg-zinc-50'} p-4 rounded-xl border ${isDarkMode ? 'border-zinc-700' : 'border-zinc-200'}`}>
                  <p className={`text-base ${isDarkMode ? 'text-zinc-100' : 'text-zinc-800'}`}>{emergency.resolutionNotes}</p>
                </div>
              </div>
            )}

            {/* Razón de Cancelación */}
            {emergency.cancellationReason && (
              <div className="flex flex-col gap-4">
                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-zinc-500' : 'text-zinc-500'} mb-4`}>
                  <span className="mr-2 opacity-50">🚫</span> Razón de Cancelación
                </h3>
                <div className={`${isDarkMode ? 'bg-zinc-800/40 border-zinc-700' : 'bg-zinc-50 border-zinc-200'} p-4 rounded-xl border`}>
                  <p className={`text-base ${isDarkMode ? 'text-zinc-300' : 'text-zinc-800'}`}>{emergency.cancellationReason}</p>
                </div>
              </div>
            )}

            {/* Historial del Evento - Sobrio y Monocromático */}
            <div className="flex flex-col gap-4">
              <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-zinc-500' : 'text-zinc-500'}`}>
                <span className="mr-2 opacity-50">⏳</span> Cronología de la Alerta
              </h3>
              <div className={`${isDarkMode ? 'bg-zinc-900/40 border-zinc-800' : 'bg-white border-zinc-200'} p-10 rounded-2xl border relative overflow-hidden`}>
                <div className="absolute left-[47px] top-10 bottom-10 w-px bg-zinc-200 dark:bg-zinc-800"></div>
                <div className="space-y-10 relative z-10">
                  {/* Activación */}
                  <div className="flex items-start space-x-8">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-zinc-800 border-zinc-700 text-zinc-400' : 'bg-white border-zinc-200 text-zinc-600'}`}>🚨</div>
                    <div>
                      <div className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Inicio de Alerta</div>
                      <div className={`text-base font-bold ${isDarkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>{formatTime(emergency.activatedAt)}</div>
                      <div className={`text-xs mt-1 ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Recepción de señal vía {emergency.triggerType}</div>
                    </div>
                  </div>

                  {/* Atención */}
                  {emergency.attendingAt && (
                    <div className="flex items-start space-x-8">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-zinc-800 border-zinc-700 text-zinc-400' : 'bg-white border-zinc-200 text-zinc-600'}`}>👨‍🚒</div>
                      <div>
                        <div className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Respuesta / Atención</div>
                        <div className={`text-base font-bold ${isDarkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>{formatTime(emergency.attendingAt)}</div>
                      </div>
                    </div>
                  )}

                  {/* Resolución */}
                  {(emergency.resolvedAt || emergency.cancelledAt) && (
                    <div className="flex items-start space-x-8">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${emergency.resolvedAt ? (isDarkMode ? 'bg-zinc-800 border-zinc-700 text-zinc-400' : 'bg-white border-zinc-200 text-zinc-600') : (isDarkMode ? 'bg-zinc-800 border-zinc-700 text-zinc-400' : 'bg-white border-zinc-200 text-zinc-600')}`}>
                        {emergency.resolvedAt ? '✔️' : '✖️'}
                      </div>
                      <div>
                        <div className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-zinc-500' : 'text-zinc-400'}`}>Fin de Alerta</div>
                        <div className={`text-base font-bold ${isDarkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>
                          {formatTime(emergency.resolvedAt || emergency.cancelledAt || '')}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Pie de Página Fijo Compacto */}
        <div className={`p-6 border-t shrink-0 ${isDarkMode ? 'bg-slate-900/5 backdrop-blur-[100px] border-blue-900/50' : 'bg-blue-50/30 border-blue-100'}`}>

          {/* Listado de Comentarios Historificados */}
          {(emergency.comments && emergency.comments.length > 0) && (
            <div className="mb-4 flex flex-col gap-2">
              <label className={`block text-[8px] font-bold uppercase tracking-[0.2em] opacity-40 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Histórico de Gestión
              </label>
              <div className={`max-h-[120px] overflow-y-auto p-3 rounded-lg border space-y-3 custom-scrollbar ${isDarkMode ? 'bg-slate-950/40 border-blue-900/40' : 'bg-white border-blue-100 shadow-sm'}`}>
                {emergency.comments.map((comment, idx) => (
                  <div key={idx} className="flex flex-col gap-0.5 border-l border-blue-500/30 pl-3 py-0.5">
                    <div className="flex justify-between items-center">
                      <span className={`text-[9px] font-bold ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>{comment.operator}</span>
                      <span className={`text-[8px] font-mono opacity-40 ${isDarkMode ? 'text-slate-500' : 'text-slate-400'}`}>{formatTime(comment.timestamp)}</span>
                    </div>
                    <p className={`text-xs ${isDarkMode ? 'text-white/70' : 'text-slate-700'}`}>{comment.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Input de Nueva Gestión Compacto */}
          <div className="mb-4">
            <label htmlFor="emergency-notes" className={`block text-[8px] font-bold uppercase tracking-[0.2em] mb-2 opacity-40 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Registro de Gestión:
            </label>
            <div className="relative">
              <textarea
                id="emergency-notes"
                rows={1}
                readOnly={emergency.status === 'resolved' || emergency.status === 'cancelled'}
                className={`w-full rounded-xl border py-2 px-4 text-xs outline-none transition-all focus:ring-1 focus:ring-blue-500/30 ${(emergency.status === 'resolved' || emergency.status === 'cancelled')
                  ? (isDarkMode ? 'bg-slate-950 border-blue-900/30 text-slate-500 cursor-not-allowed' : 'bg-slate-50 text-slate-400 cursor-not-allowed')
                  : (isDarkMode ? 'bg-slate-950/60 border-blue-900/50 text-white/90 focus:border-blue-500/50' : 'bg-white border-blue-200 text-slate-900 focus:border-blue-400')
                  }`}
                placeholder={emergency.status === 'resolved' || emergency.status === 'cancelled' ? "Registro Finalizado" : "Ingrese detalles..."}
                value={(emergency.status === 'resolved' || emergency.status === 'cancelled') ? (emergency.resolutionNotes || emergency.cancellationReason || 'Cierre registrado') : notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              {(emergency.status === 'active' || emergency.status === 'attending') && (
                <button
                  onClick={() => {
                    if (notes.trim()) {
                      onAction?.('comment', { emergencyId: emergency.id, text: notes });
                      setNotes('');
                    }
                  }}
                  className="absolute top-1/2 -translate-y-1/2 right-2 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-md transition-all shadow-md active:scale-95 text-[8px] font-bold uppercase tracking-wider"
                >
                  Cargar
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 text-xs">
            {/* Botones de Gestión Operativa Compactos */}
            {(emergency.status === 'active' || emergency.status === 'attending') && onAction && (
              <>
                {emergency.status === 'active' && (
                  <button
                    onClick={() => {
                      onAction('attend', { emergencyId: emergency.id, notes: 'Inicio gestión' });
                    }}
                    className={`px-5 py-2 bg-blue-600 text-white rounded-lg font-bold uppercase tracking-wider hover:bg-blue-500 transition-all border border-blue-400/20 flex items-center gap-2 active:scale-95 text-[10px]`}
                  >
                    <span>Iniciar</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    onAction('resolve', { emergencyId: emergency.id, notes: notes || 'Finalización' });
                    setNotes('');
                  }}
                  className={`px-5 py-2 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-blue-400 border-blue-900/50' : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200'} rounded-lg font-bold uppercase tracking-wider transition-all border flex items-center gap-2 active:scale-95 text-[10px]`}
                >
                  <span className="opacity-50">✅</span>
                  <span>Finalizar</span>
                </button>

                <button
                  onClick={() => {
                    onAction('cancel', { emergencyId: emergency.id, notes: notes || 'Anulación' });
                    setNotes('');
                  }}
                  className={`px-5 py-2 ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700' : 'bg-red-900/10 hover:bg-red-900/20'} text-red-500/80 rounded-lg font-bold uppercase tracking-wider transition-all border border-red-900/20 flex items-center gap-2 active:scale-95 text-[10px]`}
                >
                  <span className="opacity-50">❌</span>
                  <span>Anular</span>
                </button>
              </>
            )}

            <button
              onClick={onClose}
              className={`px-5 py-2 rounded-lg font-bold uppercase tracking-wider transition-all border ${isDarkMode
                ? 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700 hover:text-slate-200'
                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200 hover:text-slate-900'
                } active:scale-95 text-[10px]`}
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmergencyDetailsModal;
