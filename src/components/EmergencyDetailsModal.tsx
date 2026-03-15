import React, { useState, useEffect } from 'react';
import { Emergency } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { useUser } from '../contexts/UserContext';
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

// Componente interno para manejar la animación de revelado al hacer scroll
const ChronologyItem: React.FC<{ children: React.ReactNode, isLast?: boolean }> = ({ children, isLast }) => {
  const { isDarkMode } = useTheme();
  const [isVisible, setIsVisible] = React.useState(false);
  const domRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => setIsVisible(entry.isIntersecting));
    }, { threshold: 0.1 });

    const currentRef = domRef.current;
    if (currentRef) observer.observe(currentRef);

    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, []);

  return (
    <div
      ref={domRef}
      className={`chronology-item relative ${isVisible ? 'chronology-item-visible' : 'chronology-item-hidden'}`}
    >
      {!isLast && (
        <div className={`absolute left-[22.5px] top-[56px] bottom-[-32px] w-0 border-l-[1.5px] border-solid ${isDarkMode ? 'border-blue-500/25' : 'border-blue-600/20'} pointer-events-none z-0`}></div>
      )}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};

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
  const { currentUser } = useUser();
  const classes = getThemeClasses(isDarkMode);

  const [showAnimation, setShowAnimation] = useState(false);
  const [notes, setNotes] = useState('');
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [isChronologyExpanded, setIsChronologyExpanded] = useState(false);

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
    const date = new Date(timestamp);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    const seconds = date.getSeconds().toString().padStart(2, '0');

    return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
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
      className={`!m-0 !p-0 fixed inset-0 z-[1060] overflow-hidden flex justify-end transition-opacity ease-in-out pointer-events-none ${showAnimation && isOpen ? 'opacity-100' : 'opacity-0'}`}
      style={{ transitionDuration: '1200ms' }}
    >
      {/* Backdrop de fondo — Muy sutil para que el ojo se enfoque en el cristal lateral */}
      <div
        className={`absolute inset-0 bg-black/10 transition-opacity pointer-events-none ${showAnimation && isOpen ? 'opacity-100' : 'opacity-0'}`}
        style={{ transitionDuration: '1000ms' }}
      />

      {/* Panel Lateral — Ghost Glass de Alta Definición (Cristal Extremo) */}
      <div
        className={`relative h-full shadow-2xl flex flex-col transform transition-transform ease-[cubic-bezier(0.22,1,0.36,1)] border-l w-full md:w-[45vw] lg:w-[40vw] pointer-events-auto backdrop-blur-3xl
          ${isDarkMode ? 'bg-slate-950/35 border-white/20' : 'bg-white/45 border-blue-200/50'}
          ${showAnimation && isOpen ? 'translate-x-0' : 'translate-x-full'}`}
        style={{
          transitionDuration: '1200ms'
        }}
      >
        {/* Header Ghost Glass Superior Fixed — Totalmente Sincronizado (Transparente) */}
        <div className={`sticky top-0 z-[1070] flex justify-between items-center pl-4 md:pl-8 pr-12 md:pr-16 py-4 md:py-6 border-b transition-all duration-300 ${isDarkMode ? 'bg-transparent border-white/10' : 'bg-transparent border-slate-200/20'}`}>
          <div className="flex items-center space-x-6">
            <div className="flex flex-col text-left">
              <h1 className={`text-lg md:text-xl font-bold tracking-tight flex items-center gap-3 ${isDarkMode ? 'text-white/95' : 'text-slate-900'}`}>
                <span className="truncate">Detalle de Emergencia</span>
                <div className="flex items-center gap-2 group/id">
                  <span className={`font-mono text-base md:text-lg opacity-40 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                    #{emergency.id.split('_')[1]}
                  </span>
                  <button
                    onClick={() => {
                      const id = `#${emergency.id.split('_')[1]}`;
                      navigator.clipboard.writeText(id);
                    }}
                    className="p-1.5 rounded-md hover:bg-white/10 transition-all opacity-0 group-hover/id:opacity-100"
                    title="Copiar ID"
                  >
                    <svg className="w-3.5 h-3.5 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                  </button>
                </div>
              </h1>
              <div className="flex items-center space-x-5 mt-1">
                <span className={`flex items-center px-3 py-1 rounded-md border text-[10px] font-bold uppercase tracking-[0.3em] whitespace-nowrap
                  ${emergency.status === 'active' ? 'bg-red-500/5 border-red-500/20 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.05)]' :
                    emergency.status === 'attending' ? 'bg-orange-500/5 border-orange-500/20 text-orange-500' :
                      emergency.status === 'resolved' ? 'bg-green-500/5 border-green-500/20 text-green-500' :
                        'bg-slate-500/5 border-slate-500/20 text-slate-400'
                  }`}>
                  <span className={`w-1.5 h-1.5 rounded-full mr-2.5 
                    ${emergency.status === 'active' ? 'bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.5)]' :
                      emergency.status === 'attending' ? 'bg-orange-500' :
                        emergency.status === 'resolved' ? 'bg-green-500' :
                          'bg-slate-500'
                    }`}></span>
                  {
                    ({
                      'active': 'Activa',
                      'attending': 'En Proceso',
                      'resolved': 'Resuelta',
                      'cancelled': 'Anulada'
                    } as Record<string, string>)[emergency.status] || 'Desconocido'
                  }
                </span>
                <div className={`text-[10px] font-mono px-3 py-1 rounded-md border ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                  T+ {currentDuration}
                </div>
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className={`absolute top-2 right-2 md:top-3 md:right-3 rounded-xl w-10 h-10 flex items-center justify-center transition-all z-[1080] ${isDarkMode ? 'text-slate-400 hover:bg-white/10 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'} active:scale-90`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Cuerpo con Scroll — Transparencia Fluida */}
        <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col bg-transparent">
          <div className="p-4 md:p-8 flex flex-col gap-6 md:gap-10 flex-1">
            {/* Compact State Info - Cristal Ultra-Fino */}
            <div className={`${isDarkMode ? 'bg-blue-900/5 border-blue-500/15' : 'bg-blue-50/40 border-blue-100/50'} rounded-2xl border overflow-hidden`}>
              <div className="p-4 md:p-8 flex flex-col gap-8">
                <div className="flex items-center space-x-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl border ${emergency.status === 'active' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                    'bg-blue-500/10 text-blue-400 border-blue-500/20'
                    }`}>
                    {getStatusIcon(emergency.status)}
                  </div>
                  <div>
                    <div className={`text-[10px] uppercase tracking-widest font-bold opacity-40 ${isDarkMode ? 'text-blue-100' : 'text-blue-900'}`}>Estatus de Alerta</div>
                    <div className={`text-lg font-bold ${isDarkMode ? 'text-white' : 'text-blue-900'} uppercase tracking-tight`}>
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

                <div className={`grid grid-cols-2 gap-x-6 gap-y-5 pt-6 border-t ${isDarkMode ? 'border-blue-500/20' : 'border-blue-100'}`}>
                  <div>
                    <span className={`text-[9px] uppercase tracking-[0.2em] font-bold opacity-30 ${isDarkMode ? 'text-blue-100' : 'text-blue-900'}`}>Canal</span>
                    <div className={`font-semibold text-xs mt-1 ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`}>{emergency.triggerType}</div>
                  </div>
                  <div>
                    <span className={`text-[9px] uppercase tracking-[0.2em] font-bold opacity-30 ${isDarkMode ? 'text-blue-100' : 'text-blue-900'}`}>Apertura</span>
                    <div className={`font-mono text-[11px] mt-1 ${isDarkMode ? 'text-blue-400' : 'text-blue-500'}`}>{formatTime(emergency.activatedAt)}</div>
                  </div>
                  <div>
                    <span className={`text-[9px] uppercase tracking-[0.2em] font-bold opacity-30 ${isDarkMode ? 'text-blue-100' : 'text-blue-900'}`}>Última Ubic.</span>
                    <div className={`font-mono text-[11px] mt-1 ${isDarkMode ? 'text-blue-400' : 'text-blue-500'}`}>{formatTime(emergency.lastLocationUpdate)}</div>
                  </div>
                  {emergency.status !== 'active' && (
                    <div>
                      <span className={`text-[9px] uppercase tracking-[0.2em] font-bold opacity-30 ${isDarkMode ? 'text-blue-100' : 'text-blue-900'}`}>Cierre</span>
                      <div className={`font-mono text-[11px] mt-1 ${isDarkMode ? 'text-blue-400' : 'text-blue-500'}`}>{formatTime(emergency.resolvedAt || emergency.cancelledAt || '')}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Ubicación Geográfica - Sobrio y Desplegable */}
            {emergency.location && (
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-b pb-3 border-blue-900/20">
                  <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
                    <span className="mr-2 opacity-70">📍</span> Ubicación de la Emergencia
                  </h3>
                  <button
                    onClick={() => setIsMapExpanded(!isMapExpanded)}
                    className={`text-[10px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full transition-all border ${isMapExpanded
                      ? 'bg-blue-600 text-white border-blue-500'
                      : (isDarkMode ? 'bg-slate-900 text-blue-400 border-blue-900/60' : 'bg-blue-50 text-blue-700 border-blue-200')
                      } hover:scale-105 active:scale-95 shadow-sm font-bold`}
                  >
                    {isMapExpanded ? 'Ocultar Mapa' : 'Visualizar Mapa'}
                  </button>
                </div>

                <div className="flex flex-col gap-5">
                  {/* Mapa Desplegable */}
                  {isMapExpanded && (
                    <div className={`h-[320px] rounded-2xl overflow-hidden border ${isDarkMode ? 'border-blue-900/50' : 'border-blue-100'} shadow-inner relative z-10 animate-in fade-in slide-in-from-top-2 duration-300`}>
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
                            html: `<div class="w-8 h-8 rounded-full border-2 border-white bg-blue-900 shadow-xl flex items-center justify-center text-xs">⚫</div>`,
                            className: 'custom-div-icon',
                            iconSize: [32, 32],
                            iconAnchor: [16, 32]
                          })}
                        />
                        <MapCenterer coords={[emergency.location.latitude, emergency.location.longitude]} />
                      </MapContainer>
                    </div>
                  )}

                  {/* Datos de Ubicación en Formato Filas */}
                  <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-blue-50/20 border-blue-100'} p-8 rounded-3xl border flex flex-col gap-8`}>
                    {/* Fila: Coordenadas */}
                    <div className="pb-8 border-b border-blue-900/20">
                      <span className={`block text-[11px] font-bold uppercase mb-3 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Geolocalización GPS</span>
                      <div className="flex flex-col gap-2">
                        <div className={`w-full text-[10px] font-mono px-3 py-1.5 rounded-md border flex justify-between items-center ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-slate-200/50 text-slate-600 border-slate-200'}`}>
                          <span className="opacity-60 uppercase">Latitud</span>
                          <span className="font-bold text-blue-500">{emergency.location.latitude.toFixed(6)}</span>
                        </div>
                        <div className={`w-full text-[10px] font-mono px-3 py-1.5 rounded-md border flex justify-between items-center ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-slate-200/50 text-slate-600 border-slate-200'}`}>
                          <span className="opacity-60 uppercase">Longitud</span>
                          <span className="font-bold text-blue-500">{emergency.location.longitude.toFixed(6)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Fila: Dirección */}
                    <div className="pb-6 border-b border-blue-900/20">
                      <span className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Punto de Referencia Exacto</span>
                      <div className={`text-lg mt-2 leading-relaxed font-bold ${isDarkMode ? 'text-blue-100' : 'text-blue-800'}`}>
                        {typeof emergency.location.address === 'string'
                          ? emergency.location.address
                          : (emergency.location.address?.fullAddress || 'Localizando dirección...')}
                      </div>
                    </div>

                    {/* Fila: Ciudad y Zona */}
                    <div className="grid grid-cols-2 gap-8">
                      <div>
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Jurisdicción / Ciudad</span>
                        <div className={`text-base font-bold ${isDarkMode ? 'text-blue-300' : 'text-blue-700'} mt-1 flex items-center gap-2`}>
                          <span>🏙️</span>
                          <span>
                            {typeof emergency.location.address === 'object' && emergency.location.address !== null
                              ? (emergency.location.address.city || emergency.userProfile.city || 'Desconocida')
                              : (emergency.userProfile.city || 'Identificando...')}
                          </span>
                        </div>
                      </div>
                      <div className="border-l border-blue-900/20 pl-8">
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Barrio / Zona</span>
                        <div className={`text-base font-bold ${isDarkMode ? 'text-blue-300' : 'text-blue-700'} mt-1 flex items-center gap-2`}>
                          <span>📍</span>
                          <span>
                            {typeof emergency.location.address === 'object' && emergency.location.address !== null
                              ? (emergency.location.address.neighborhood || emergency.userProfile.neighborhood || 'N/A')
                              : (emergency.userProfile.neighborhood || 'N/A')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Perfil del Usuario - Estilo Técnico Monocromático */}
            {emergency.userProfile && Object.keys(emergency.userProfile).length > 0 && (
              <div className="flex flex-col gap-6">
                <h3 className={`text-sm font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
                  <span className="mr-3 opacity-60">👤</span> Registro de Identidad Operativo
                </h3>

                <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-blue-50/10 border-blue-100'} p-10 rounded-3xl shadow-sm border flex flex-col gap-10`}>
                  {/* Fila 1: Nombre */}
                  <div className="pb-8 border-b border-blue-900/20">
                    <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Nombre Completo del Usuario</span>
                    <span className={`text-2xl font-bold ${isDarkMode ? 'text-blue-50' : 'text-blue-900'} tracking-tight`}>
                      {emergency.userProfile.fullName ||
                        `${emergency.userProfile.firstName || ''} ${emergency.userProfile.lastName || ''}`.trim() ||
                        emergency.userProfile.name ||
                        'Nombre no registrado'}
                    </span>
                  </div>

                  {/* Fila 2: Documento y Teléfono */}
                  <div className="grid grid-cols-2 gap-0 pb-8 border-b border-blue-900/20">
                    <div className="text-center pr-10 border-r border-blue-900/20">
                      <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Documento (CI)</span>
                      <span className={`text-2xl font-mono font-bold ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                        {emergency.userProfile.documentNumber || emergency.userProfile.dni || 'N/A'}
                      </span>
                    </div>
                    <div className="text-center pl-10">
                      <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Móvil Principal</span>
                      <span className={`text-2xl font-mono font-bold ${isDarkMode ? 'text-blue-50' : 'text-blue-900'}`}>
                        {emergency.userProfile.phoneNumber || emergency.userProfile.phone || 'N/A'}
                      </span>
                    </div>
                  </div>

                  {/* Fila 3: Email */}
                  <div className="pb-8 border-b border-blue-900/20">
                    <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Correo Electrónico</span>
                    <span className={`text-lg font-bold ${isDarkMode ? 'text-blue-300' : 'text-blue-700'} break-words flex items-center gap-2`}>
                      <span>✉️</span>
                      <span>{emergency.userProfile.email || 'N/A'}</span>
                    </span>
                  </div>

                  {/* Fila 4: Telemetría */}
                  <div className="pt-2">
                    <span className={`block text-[11px] font-bold uppercase mb-3 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Telemetría Dispositivo</span>
                    <div className="flex flex-col gap-2">
                      <div className={`w-full text-[10px] font-mono px-3 py-1.5 rounded-md border flex justify-between items-center ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-slate-200/50 text-slate-600 border-slate-200'}`}>
                        <span className="opacity-60 uppercase">Estado Batería</span>
                        <span className="font-bold text-blue-500">🔋 94%</span>
                      </div>
                      <div className={`w-full text-[10px] font-mono px-3 py-1.5 rounded-md border flex justify-between items-center ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-slate-200/50 text-slate-600 border-slate-200'}`}>
                        <span className="opacity-60 uppercase">Conexión Red</span>
                        <span className="font-bold text-blue-500">📶 4G/LTE</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Contacto de Auxilio - Reducir color */}
                {(emergency.userProfile.emergencyContactName || emergency.userProfile.emergencyContactPhone) && (
                  <div className={`p-8 rounded-3xl border ${isDarkMode ? 'bg-blue-950/10 border-blue-900/40' : 'bg-blue-50/50 border-blue-100'} flex flex-col md:flex-row md:items-center justify-between gap-8 mt-4 shadow-sm`}>
                    <div className="flex items-center space-x-6">
                      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl ${isDarkMode ? 'bg-blue-500/10' : 'bg-blue-100'}`}>
                        🛡️
                      </div>
                      <div>
                        <div className={`text-[11px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Contacto de Auxilio Registrado</div>
                        <div className={`text-xl font-bold ${isDarkMode ? 'text-zinc-100' : 'text-zinc-900'}`}>{emergency.userProfile.emergencyContactName}</div>
                      </div>
                    </div>
                    <div className={`px-10 py-4 rounded-2xl text-2xl font-mono font-bold border ${isDarkMode ? 'bg-slate-950 text-white border-blue-900/60 shadow-2xl' : 'bg-white text-blue-700 border-blue-200'}`}>
                      {emergency.userProfile.emergencyContactPhone}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Perfil Médico - Formato Filas Técnicas */}
            {emergency.medicalProfile && Object.keys(emergency.medicalProfile).length > 0 && (
              <div className="flex flex-col gap-6">
                <h3 className={`text-sm font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
                  <span className="mr-3 opacity-60">🏥</span> Historial y Perfil Médico
                </h3>
                <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-blue-50/10 border-blue-100'} p-10 rounded-3xl border flex flex-col gap-8 shadow-sm`}>
                  {/* Fila: Tipo de Sangre y Alergias Críticas */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 pb-8 border-b border-blue-900/20">
                    <div className={`p-6 rounded-2xl border ${isDarkMode ? 'bg-red-500/5 border-red-500/20' : 'bg-red-50/50 border-red-100'}`}>
                      <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Tipo de Sangre</span>
                      <span className={`text-3xl font-bold ${isDarkMode ? 'text-white' : 'text-blue-900'}`}>{emergency.medicalProfile.bloodType || 'N/A'}</span>
                    </div>
                    <div>
                      <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Alergias Conocidas</span>
                      <div className={`text-lg font-bold ${isDarkMode ? 'text-orange-400' : 'text-orange-600'}`}>
                        {emergency.medicalProfile.allergies || 'Ninguna registrada'}
                      </div>
                    </div>
                  </div>

                  {/* Fila: Condiciones y Medicamentos */}
                  <div className="space-y-8 pb-8 border-b border-blue-900/20">
                    <div>
                      <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Condiciones Médicas Preexistentes</span>
                      <p className={`text-lg font-bold leading-relaxed ${isDarkMode ? 'text-blue-50' : 'text-blue-900'}`}>
                        {emergency.medicalProfile.medicalConditions || 'Sin condiciones reportadas'}
                      </p>
                    </div>
                    <div>
                      <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Medicamentos Actuales</span>
                      <p className={`text-lg font-medium opacity-80 ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`}>
                        {emergency.medicalProfile.medications || 'No consume medicamentos'}
                      </p>
                    </div>
                  </div>

                  {/* Fila: Seguro y Doctor Operativo */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                    <div>
                      <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Seguro Médico</span>
                      <span className={`text-lg font-bold ${isDarkMode ? 'text-blue-100' : 'text-blue-900'}`}>{emergency.medicalProfile.insuranceInfo || 'N/A'}</span>
                    </div>
                    <div className="lg:border-l lg:border-blue-900/20 lg:pl-10">
                      <span className={`block text-[11px] font-bold uppercase mb-1 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Médico de Referencia</span>
                      <div className={`text-lg font-bold ${isDarkMode ? 'text-blue-50' : 'text-blue-900'}`}>{emergency.medicalProfile.doctorName || 'N/A'}</div>
                      <div className="text-base font-mono opacity-50">{emergency.medicalProfile.doctorContact}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Contactos de Emergencia */}
            {(emergency.contacts && emergency.contacts.length > 0) || emergency.userProfile?.emergencyContactName || emergency.userProfile?.emergencyContactPhone ? (
              <div className="flex flex-col gap-4">
                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'} mb-4`}>
                  <span className="mr-2 opacity-70">📱</span> Contactos de Emergencia
                </h3>
                <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-blue-50/10 border-blue-100'} p-7 rounded-xl border flex flex-col gap-4 shadow-sm`}>

                  {/* Contacto de Emergencia del Perfil */}
                  {(emergency.userProfile?.emergencyContactName || emergency.userProfile?.emergencyContactPhone) && (
                    <div className={`${isDarkMode ? 'bg-blue-950/40 border-blue-800' : 'bg-white border-blue-100 shadow-sm'} p-4 rounded-xl border`}>
                      <div className="text-base">
                        <div className={`font-semibold ${isDarkMode ? 'text-blue-50' : 'text-blue-900'} mb-1`}>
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
                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'} mb-4`}>
                  <span className="mr-2 opacity-70">📝</span> Notas de Cierre
                </h3>
                <div className={`${isDarkMode ? 'bg-blue-900/10 border-blue-900/40' : 'bg-blue-50/50 border-blue-100'} p-5 rounded-2xl border shadow-sm`}>
                  <p className={`text-base leading-relaxed ${isDarkMode ? 'text-blue-50' : 'text-blue-900'}`}>{emergency.resolutionNotes}</p>
                </div>
              </div>
            )}

            {/* Razón de Cancelación */}
            {emergency.cancellationReason && (
              <div className="flex flex-col gap-4">
                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'} mb-4`}>
                  <span className="mr-2 opacity-70">🚫</span> Razón de Cancelación
                </h3>
                <div className={`${isDarkMode ? 'bg-red-950/10 border-red-900/30' : 'bg-red-50 border-red-100'} p-5 rounded-2xl border shadow-sm`}>
                  <p className={`text-base leading-relaxed ${isDarkMode ? 'text-red-400' : 'text-red-900'}`}>{emergency.cancellationReason}</p>
                </div>
              </div>
            )}

            {/* Historial del Evento - Sobrio y Monocromático */}
            <div className="flex flex-col gap-6">
              <h3 className={`text-sm font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
                <span className="mr-3 opacity-60">⏳</span> Cronología de la Alerta
              </h3>
              <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-blue-50/10 border-blue-100'} p-8 rounded-2xl border relative overflow-hidden`}>
                <div className="space-y-12 relative z-10">
                  {(() => {
                    const items: React.ReactNode[] = [];

                    // 1. Activación
                    items.push(
                      <ChronologyItem key="activation" isLast={!emergency.attendingAt && (!emergency.comments || emergency.comments.length === 0) && !emergency.resolvedAt && !emergency.cancelledAt}>
                        <div className="flex items-start space-x-6">
                          <div className={`w-[46px] h-[46px] rounded-xl flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-slate-900 border-blue-900/50 text-blue-400 shadow-blue-900/20' : 'bg-white border-blue-200 text-blue-600 shadow-blue-100'}`}>
                            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                          </div>
                          <div className="pt-1 flex-1">
                            <div className="flex justify-between items-baseline gap-4 mb-1">
                              <div className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'} truncate`}>Inicio de Alerta</div>
                              <div className={`text-sm font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white' : 'text-black'}`}>{formatTime(emergency.activatedAt)}</div>
                            </div>
                            <div className={`text-base font-bold ${isDarkMode ? 'text-blue-50' : 'text-blue-900'}`}>Alerta Activada</div>
                            <div className={`text-sm mt-1 opacity-60 ${isDarkMode ? 'text-blue-300' : 'text-blue-500'}`}>Vía {emergency.triggerType}</div>
                          </div>
                        </div>
                      </ChronologyItem>
                    );

                    // 2. Atención
                    if (emergency.attendingAt) {
                      items.push(
                        <ChronologyItem key="attending" isLast={(!emergency.comments || emergency.comments.length === 0) && !emergency.resolvedAt && !emergency.cancelledAt}>
                          <div className="flex items-start space-x-6">
                            <div className={`w-[46px] h-[46px] rounded-xl flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-slate-900 border-blue-900/50 text-blue-400 shadow-blue-900/20' : 'bg-white border-blue-200 text-blue-600 shadow-blue-100'}`}>
                              <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                            </div>
                            <div className="pt-1 flex-1">
                              <div className="flex justify-between items-baseline gap-4 mb-1">
                                <div className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'} truncate`}>Respuesta / Atención</div>
                                <div className={`text-sm font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white' : 'text-black'}`}>{formatTime(emergency.attendingAt)}</div>
                              </div>
                              <div className={`text-base font-bold ${isDarkMode ? 'text-blue-50' : 'text-blue-900'}`}>
                                En curso por {emergency.assignedOperator ? `@${emergency.assignedOperator}` : 'Operador'}
                              </div>
                            </div>
                          </div>
                        </ChronologyItem>
                      );
                    }

                    // 3. Comentarios
                    if (emergency.comments && emergency.comments.length > 0) {
                      emergency.comments.forEach((comment: any, idx: number) => {
                        items.push(
                          <ChronologyItem
                            key={`comment-${idx}`}
                            isLast={idx === emergency.comments!.length - 1 && !emergency.resolvedAt && !emergency.cancelledAt}
                          >
                            <div className="flex items-start space-x-6">
                              <div className={`w-[46px] h-[46px] rounded-xl flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-slate-900 border-blue-900/30 text-blue-500/40 shadow-blue-900/10' : 'bg-white border-blue-100 text-blue-400 shadow-blue-50'}`}>
                                <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                              </div>
                              <div className="pt-1 flex-1">
                                <div className="flex justify-between items-baseline gap-4 mb-1">
                                  <div className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'} truncate`}>Gestión: {comment.operator}</div>
                                  <div className={`text-sm font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white' : 'text-black'}`}>{formatTime(comment.timestamp)}</div>
                                </div>
                                <div className={`mt-3 py-4 px-5 rounded-2xl border font-mono text-sm break-words whitespace-pre-wrap leading-relaxed shadow-sm
                                  ${isDarkMode
                                    ? 'bg-slate-950/40 border-white/5 text-white/95'
                                    : 'bg-slate-100 border-black/5 text-slate-900'}`}>
                                  {comment.text && comment.text.includes('RESPUESTA RÁPIDA:') ? (
                                    <>
                                      <span className={`font-black tracking-widest ${isDarkMode ? 'text-cyan-400' : 'text-cyan-600'}`}>
                                        RESPUESTA RÁPIDA:
                                      </span>
                                      <br />
                                      <div className="mt-2 text-base font-bold">
                                        {comment.text.split('RESPUESTA RÁPIDA:')[1]?.trim()}
                                      </div>
                                    </>
                                  ) : (
                                    comment.text
                                  )}
                                </div>
                              </div>
                            </div>
                          </ChronologyItem>
                        );
                      });
                    }

                    // 4. Resolución
                    if (emergency.resolvedAt || emergency.cancelledAt) {
                      items.push(
                        <ChronologyItem key="resolution" isLast={true}>
                          <div className="flex items-start space-x-6">
                            <div className={`w-[46px] h-[46px] rounded-xl flex items-center justify-center shrink-0 border shadow-sm ${emergency.resolvedAt ? (isDarkMode ? 'bg-slate-900 border-green-900/40 text-green-500 shadow-green-900/10' : 'bg-white border-green-200 text-green-600 shadow-green-50') : (isDarkMode ? 'bg-slate-900 border-red-900/40 text-red-500 shadow-red-900/10' : 'bg-white border-red-200 text-red-600 shadow-red-50')}`}>
                              {emergency.resolvedAt ?
                                <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg> :
                                <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                              }
                            </div>
                            <div className="pt-1 flex-1">
                              <div className="flex justify-between items-baseline gap-4 mb-1">
                                <div className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'} truncate`}>Finalización</div>
                                <div className={`text-sm font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white' : 'text-black'}`}>
                                  {formatTime(emergency.resolvedAt || emergency.cancelledAt || '')}
                                </div>
                              </div>
                              <div className={`text-base font-bold ${emergency.resolvedAt ? (isDarkMode ? 'text-green-400' : 'text-green-700') : (isDarkMode ? 'text-red-400' : 'text-red-700')}`}>
                                {emergency.resolvedAt ? 'Emergencia Resuelta' : 'Emergencia Anulada'}
                              </div>
                              <div className={`mt-3 py-4 px-5 rounded-2xl border font-mono text-sm break-words whitespace-pre-wrap leading-relaxed shadow-sm
                                ${emergency.resolvedAt
                                  ? (isDarkMode ? 'bg-slate-950/40 border-green-500/20 text-white/95' : 'bg-green-50/50 border-green-600/10 text-slate-900')
                                  : (isDarkMode ? 'bg-slate-950/40 border-red-500/20 text-white/95' : 'bg-red-50/50 border-red-600/10 text-slate-900')
                                }`}>
                                {emergency.resolutionNotes || emergency.cancellationReason}
                              </div>
                            </div>
                          </div>
                        </ChronologyItem>
                      );
                    }

                    // Lógica de colapso
                    if (items.length > 5) {
                      if (!isChronologyExpanded) {
                        return (
                          <>
                            {items.slice(0, 3)}
                            <div className="relative py-2 flex justify-center">
                              {/* Línea extendida para el botón */}
                              <div className={`absolute left-[22.5px] top-[-48px] bottom-[-24px] w-0 border-l-[1.5px] border-solid ${isDarkMode ? 'border-blue-500/25' : 'border-blue-600/20'} pointer-events-none z-0`}></div>
                              <button
                                onClick={() => setIsChronologyExpanded(true)}
                                className={`relative z-10 ml-[46px] self-start px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all shadow-sm flex items-center gap-2 
                                  ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-blue-400 border border-blue-900/50' : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200'}`}
                              >
                                <span>Ver {items.length - 4} eventos más...</span>
                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
                              </button>
                            </div>
                            {items[items.length - 1]}
                          </>
                        );
                      } else {
                        return (
                          <>
                            {items.slice(0, items.length - 1)}
                            <div className="relative py-2 flex justify-center">
                              {/* Línea extendida para el botón de contraer */}
                              <div className={`absolute left-[22.5px] top-[-48px] bottom-[-24px] w-0 border-l-[1.5px] border-solid ${isDarkMode ? 'border-blue-500/25' : 'border-blue-600/20'} pointer-events-none z-0`}></div>
                              <button
                                onClick={() => setIsChronologyExpanded(false)}
                                className={`relative z-10 ml-[46px] self-start px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all shadow-sm flex items-center gap-2 
                                  ${isDarkMode ? 'bg-slate-800/60 hover:bg-slate-800 text-blue-400/70 border border-blue-900/30' : 'bg-blue-50 hover:bg-blue-100 text-blue-700/70 border border-blue-200'}`}
                              >
                                <span>Ver menos eventos</span>
                                <svg className="w-3 h-3 rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
                              </button>
                            </div>
                            {items[items.length - 1]}
                          </>
                        );
                      }
                    }

                    return <>{items}</>;
                  })()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Ghost Glass — Totalmente Sincronizado (Transparente) */}
        <div className={`p-4 md:p-6 border-t shrink-0 relative ${isDarkMode ? 'bg-transparent border-white/10' : 'bg-transparent border-blue-200/50'}`}>
          {/* Input de Nueva Gestión — Estilo Ghost Glass Cristalino */}
          <div className="mb-6">
            <label htmlFor="emergency-notes" className={`block text-[10px] font-bold uppercase tracking-[0.3em] mb-3 opacity-60 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              Registro / Gestión de Incidencia:
            </label>
            <div className="relative group/notes">
              <textarea
                id="emergency-notes"
                rows={3}
                readOnly={emergency.status === 'resolved' || emergency.status === 'cancelled' || emergency.status === 'active'}
                className={`w-full rounded-2xl border p-5 text-sm outline-none transition-all focus:ring-2 focus:ring-blue-500/30 scrollbar-hide resize-none shadow-inner
                  ${(emergency.status === 'resolved' || emergency.status === 'cancelled' || emergency.status === 'active')
                    ? (isDarkMode ? 'bg-black/20 border-white/5 text-slate-500 cursor-not-allowed' : 'bg-slate-50 border-blue-100 text-slate-400 cursor-not-allowed')
                    : (isDarkMode ? 'bg-white/[0.03] border-white/10 text-white/95 focus:border-blue-500/50 hover:bg-white/[0.05]' : 'bg-white/40 border-blue-200/50 text-slate-900 focus:border-blue-400')
                  }`}
                placeholder={
                  emergency.status === 'active'
                    ? "Active la gestión (GESTIONAR) para registrar comentarios..."
                    : (emergency.status === 'resolved' || emergency.status === 'cancelled')
                      ? "Incidencia cerrada administrativamente"
                      : "Ingrese novedades, reportes o instrucciones aquí..."
                }
                value={(emergency.status === 'resolved' || emergency.status === 'cancelled') ? (emergency.resolutionNotes || emergency.cancellationReason || 'Cierre registrado') : notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <div className="absolute inset-0 rounded-2xl pointer-events-none border border-white/5 group-hover/notes:border-white/10 transition-colors"></div>
              {emergency.status === 'attending' && (
                <button
                  onClick={() => {
                    if (notes.trim()) {
                      onAction?.('comment', {
                        emergencyId: emergency.id,
                        text: notes,
                        operator: currentUser ? `@${currentUser.username}` : 'Operador Dashboard'
                      });
                      setNotes('');
                    }
                  }}
                  className="absolute bottom-4 right-4 px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all shadow-lg active:scale-95 text-[10px] font-bold uppercase tracking-wider"
                >
                  Cargar Nota
                </button>
              )}
            </div>
          </div>

          {/* Respuestas rápidas al Móvil */}
          {(emergency.status === 'active' || emergency.status === 'attending') && onAction && (
            <div className="mb-6 flex flex-col gap-2">
              <label className={`block text-[10px] font-bold uppercase tracking-[0.3em] opacity-60 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                Respuestas Rápidas al Usuario:
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => onAction('dashboard_response', { emergencyId: emergency.id, message: 'La unidad de respuesta ya está en camino', status: 'EN CAMINO' })}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border shadow-sm ${isDarkMode ? 'bg-cyan-900/30 text-cyan-400 border-cyan-800/50 hover:bg-cyan-800/50' : 'bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100'} active:scale-95`}
                >
                  📡 En Camino
                </button>
                <button
                  onClick={() => onAction('dashboard_response', { emergencyId: emergency.id, message: 'La unidad ha llegado al lugar', status: 'LLEGÓ AL LUGAR' })}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border shadow-sm ${isDarkMode ? 'bg-cyan-900/30 text-cyan-400 border-cyan-800/50 hover:bg-cyan-800/50' : 'bg-cyan-50 text-cyan-700 border-cyan-200 hover:bg-cyan-100'} active:scale-95`}
                >
                  📍 Llegó al Lugar
                </button>
                <button
                  onClick={() => onAction('dashboard_response', { emergencyId: emergency.id, message: 'Solicitud de refuerzos recibida. Más unidades en camino.', status: 'REFUERZOS OK' })}
                  className="px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all shadow-lg active:scale-95 bg-gradient-to-r from-cyan-600 to-emerald-600 text-white border-none hover:from-cyan-500 hover:to-emerald-500"
                >
                  🚓 Refuerzos OK
                </button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            {/* Botones de Gestión Operativa Generosos */}
            {(emergency.status === 'active' || emergency.status === 'attending') && onAction && (
              <>
                {emergency.status === 'active' && (
                  <button
                    onClick={() => {
                      onAction('attend', { emergencyId: emergency.id, notes: 'Inicio gestión' });
                    }}
                    className={`px-5 py-2.5 bg-blue-600 text-white rounded-xl font-bold uppercase tracking-wider hover:bg-blue-500 transition-all border border-blue-400/20 flex items-center gap-3 active:scale-95 text-[10px] shadow-lg shadow-blue-500/10`}
                  >
                    <span>Iniciar Gestión</span>
                  </button>
                )}

                <button
                  disabled={!notes.trim()}
                  onClick={() => {
                    if (notes.trim()) {
                      onAction('resolve', {
                        emergencyId: emergency.id,
                        notes: notes.trim(),
                        operator: currentUser ? `@${currentUser.username}` : '@operador'
                      });
                      setNotes('');
                    }
                  }}
                  className={`px-5 py-2.5 rounded-xl font-bold uppercase tracking-wider transition-all border flex items-center gap-2.5 active:scale-95 text-[10px] shadow-sm 
                    ${!notes.trim() ? 'opacity-20 cursor-not-allowed grayscale' : 'hover:bg-white/[0.08] hover:border-blue-500/40 hover:text-blue-400 shadow-blue-500/10'}
                    ${isDarkMode ? 'bg-white/[0.03] text-blue-400/80 border-white/5' : 'bg-blue-50/50 text-blue-700 border-blue-200'}`}
                >
                  <span className="opacity-70 text-xs">✅</span>
                  <span>Finalizar</span>
                </button>

                <button
                  disabled={!notes.trim()}
                  onClick={() => {
                    if (notes.trim()) {
                      onAction('cancel', {
                        emergencyId: emergency.id,
                        notes: notes.trim(),
                        operator: currentUser ? `@${currentUser.username}` : '@operador'
                      });
                      setNotes('');
                    }
                  }}
                  className={`px-5 py-2.5 rounded-xl font-bold uppercase tracking-wider transition-all border flex items-center gap-2.5 active:scale-95 text-[10px] shadow-sm 
                    ${!notes.trim() ? 'opacity-20 cursor-not-allowed grayscale' : 'hover:bg-red-500/10 hover:border-red-500/40 shadow-red-500/10'}
                    ${isDarkMode ? 'bg-white/[0.03] border-white/5 text-red-500/80' : 'bg-red-50/50 border-red-200 text-red-600'}`}
                >
                  <span className="opacity-70 text-xs">❌</span>
                  <span>Anular</span>
                </button>
              </>
            )}

            <button
              onClick={onClose}
              className={`px-5 py-2.5 rounded-xl font-bold uppercase tracking-wider transition-all border ${isDarkMode
                ? 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700 hover:text-slate-200'
                : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200 hover:text-slate-900'
                } active:scale-95 text-[10px] shadow-sm`}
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
