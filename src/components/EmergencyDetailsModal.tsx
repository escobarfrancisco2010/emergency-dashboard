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
        <div className={`absolute left-[18.5px] top-[48px] bottom-[-32px] w-0 border-l-[1px] border-solid ${isDarkMode ? 'border-blue-500/10' : 'border-slate-300/30'} pointer-events-none z-0`}></div>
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
  scrollTrigger?: number;
  isCollapsed?: boolean;
  onToggleCollapse?: (collapsed: boolean) => void;
  onRefocus?: () => void;
  variant?: 'live' | 'history';
}

const EmergencyDetailsModal: React.FC<EmergencyDetailsModalProps> = ({
  emergency: incomingEmergency,
  isOpen,
  onClose,
  onAction,
  scrollTrigger,
  isCollapsed = false,
  onToggleCollapse,
  onRefocus,
  variant = 'live'
}) => {
  const { isDarkMode } = useTheme();
  const { currentUser } = useUser();
  const classes = getThemeClasses(isDarkMode);

  const [showAnimation, setShowAnimation] = useState(false);
  const [notes, setNotes] = useState('');
  const [isMapExpanded, setIsMapExpanded] = useState(false);
  const [isChronologyExpanded, setIsChronologyExpanded] = useState(false);
  const [chronologyLimit, setChronologyLimit] = useState(5);
  const chronologyRef = React.useRef<HTMLDivElement>(null);

  // Estados para secciones colapsables
  const [expandedSections, setExpandedSections] = useState({
    location: true,
    userProfile: true,
    medicalProfile: false,
    contacts: false,
    chronology: true
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const CopyButton = ({ text, label }: { text: string, label: string }) => (
    <button
      onClick={(e) => { e.stopPropagation(); copyToClipboard(text); }}
      className={`ml-2 p-1.5 rounded-md transition-all opacity-0 group-hover:opacity-100 ${isDarkMode ? 'hover:bg-white/10 text-white/60' : 'hover:bg-black/5 text-slate-500'}`}
      title={label}
    >
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
    </button>
  );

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

  // Detector de scroll para auto-colapsar la cronología si se sale de vista
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && chronologyLimit > 5) {
          setChronologyLimit(5);
        }
      },
      { threshold: 0 }
    );

    const currentRef = chronologyRef.current;
    if (currentRef) observer.observe(currentRef);

    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, [chronologyLimit]);

  // Efecto para scroll automático disparado desde el mapa
  useEffect(() => {
    if (scrollTrigger && scrollTrigger > 0 && chronologyRef.current) {
      chronologyRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [scrollTrigger]);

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
      className={`!m-0 !p-0 fixed top-20 sm:top-16 bottom-0 right-0 left-0 z-[2000] overflow-hidden flex justify-end transition-opacity ease-in-out pointer-events-none ${showAnimation && isOpen ? 'opacity-100' : 'opacity-0'}`}
      style={{ transitionDuration: '1200ms' }}
    >
      {/* Backdrop de fondo — Blur condicional según origen */}
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity cursor-pointer
          ${variant === 'history' ? 'backdrop-blur-[6px] pointer-events-auto' : 'backdrop-blur-none !bg-transparent pointer-events-none'}
          ${showAnimation && isOpen ? 'opacity-100' : 'opacity-0 !pointer-events-none'}`}
        style={{ transitionDuration: '1000ms' }}
        onClick={() => variant === 'history' && onClose()}
      />

      {/* Panel Lateral — Ghost Glass de Alta Definición (Cristal Extremo) */}
      <div
        className={`relative h-full shadow-2xl flex flex-col transform transition-all ease-[cubic-bezier(0.22,1,0.36,1)] border-l pointer-events-auto backdrop-blur-[40px]
          ${isDarkMode ? 'bg-slate-950/25 border-white/10' : 'bg-white/90 border-slate-200'}
          ${showAnimation && isOpen ? (isCollapsed ? 'translate-x-[calc(100%-48px)]' : 'translate-x-0') : 'translate-x-full'}
          ${isCollapsed ? 'w-[48px] !bg-transparent !border-none !shadow-none !backdrop-blur-0' : 'w-full md:w-[38vw] lg:w-[32vw]'}`}
        style={{
          transitionDuration: '1200ms'
        }}
      >
        {/* Header Ghost Glass Superior Fixed — Totalmente Sincronizado (Transparente) */}
        {!isCollapsed && (
          <div className={`sticky top-0 z-[1070] flex justify-between items-center pl-4 md:pl-8 pr-12 md:pr-16 py-4 md:py-6 border-b transition-all duration-300 ${isDarkMode ? 'bg-transparent border-white/10' : 'bg-white/50 border-slate-200'}`}>
            <div className="flex items-center space-x-6">
              <div className="flex flex-col text-left">
                <h1 className={`text-xl md:text-2xl font-black tracking-tight flex items-center gap-3 ${classes.textPrimary}`}>
                  <div className="flex items-center gap-2 group/id">
                    <span className="opacity-40">#</span>
                    <span>{emergency.id.split('_')[1]}</span>
                    <button
                      onClick={() => {
                        const id = `#${emergency.id.split('_')[1]}`;
                        navigator.clipboard.writeText(id);
                      }}
                      className="p-1.5 rounded-md hover:bg-white/10 transition-all opacity-0 group-hover/id:opacity-100"
                      title="Copiar ID"
                    >
                      <svg className="w-4 h-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
                    </button>
                  </div>
                </h1>
                <div className="flex items-center gap-3 mt-1 flex-nowrap overflow-x-auto no-scrollbar">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-[0.2em] whitespace-nowrap flex-shrink-0
                    ${emergency.status === 'active' ? (isDarkMode ? 'bg-red-500/5 border-red-500/20 text-red-500' : 'bg-red-50 border-red-200 text-red-600') :
                      emergency.status === 'attending' ? (isDarkMode ? 'bg-orange-500/5 border-orange-500/20 text-orange-500' : 'bg-orange-50 border-orange-200 text-orange-600') :
                      emergency.status === 'pending_confirmation' ? (isDarkMode ? 'bg-cyan-500/5 border-cyan-500/20 text-cyan-400' : 'bg-cyan-50 border-cyan-200 text-cyan-600') :
                      emergency.status === 'resolved' ? (isDarkMode ? 'bg-green-500/5 border-green-500/20 text-green-500' : 'bg-green-50 border-green-200 text-green-600') :
                      (isDarkMode ? 'bg-slate-500/5 border-slate-500/20 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500')
                    }`}>
                    <span className={`w-1.5 h-1.5 rounded-full mr-2 flex-shrink-0
                      ${emergency.status === 'active' ? 'bg-red-500 animate-pulse' :
                        emergency.status === 'attending' ? 'bg-orange-500' :
                        emergency.status === 'pending_confirmation' ? 'bg-cyan-500 animate-pulse' :
                        emergency.status === 'resolved' ? 'bg-green-500' :
                        'bg-slate-500'
                      }`}></span>
                    {({
                      'active': 'Activa',
                      'attending': 'En Proceso',
                      'pending_confirmation': 'PENDIENTE',
                      'resolved': 'Resuelta',
                      'cancelled': 'Anulada'
                    } as Record<string, string>)[emergency.status] || 'PENDIENTE'}
                  </span>

                  <button
                    onClick={onRefocus}
                    className={`flex items-center gap-2 px-2.5 py-0.5 rounded-md border transition-all hover:scale-105 active:scale-95 flex-shrink-0 whitespace-nowrap ${
                      isDarkMode ? 'bg-white/5 border-white/10 text-white/40 hover:text-white hover:bg-white/10' : 'bg-slate-100 border-slate-200 text-slate-500 hover:text-slate-800'
                    }`}
                    title="Re-enfocar en el mapa"
                  >
                    <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-[9px] font-black uppercase tracking-widest">Enfocar</span>
                  </button>

                  <div className={`text-[10px] font-mono px-2.5 py-0.5 rounded-md border flex-shrink-0 whitespace-nowrap ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-slate-100 text-slate-700 border-slate-300 font-bold'}`}>
                    T+ {currentDuration}
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => onToggleCollapse?.(true)}
              className={`absolute top-2 right-12 md:top-3 md:right-14 rounded-xl w-10 h-10 flex items-center justify-center transition-all z-[1080] 
                ${isDarkMode ? 'text-slate-400 hover:bg-white/10 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'} active:scale-90`}
              title="Contraer panel"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
            </button>

            <button
              onClick={onClose}
              className={`absolute top-2 right-2 md:top-3 md:right-3 rounded-xl w-10 h-10 flex items-center justify-center transition-all z-[1080] ${isDarkMode ? 'text-slate-400 hover:bg-white/10 hover:text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'} active:scale-90`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        )}

        {/* Estado Contraído - SÓLO el botón de flecha parpadeante */}
        {isCollapsed && (
          <div className="absolute top-0 right-0 w-12 h-full flex items-center justify-center pointer-events-auto">
            <button
              onClick={() => onToggleCollapse?.(false)}
              className="p-3 text-blue-500 hover:text-blue-400 transition-all animate-pulse absolute top-1/2 -translate-y-1/2 left-0 right-0 flex justify-center"
              title="Expandir detalles"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          </div>
        )}

      {/* Cuerpo con Scroll — Transparencia Fluida */}
      {!isCollapsed && (
        <div className="flex-1 overflow-y-auto custom-scrollbar flex flex-col bg-transparent">
            <div className="p-4 md:p-8 flex flex-col gap-6 md:gap-10 flex-1">
              {/* Compact State Info - Cristal Ultra-Fino */}
              <div className={`${isDarkMode ? 'bg-blue-900/5 border-blue-500/15' : 'bg-slate-50 border-slate-200/60'} rounded-2xl border overflow-hidden`}>
              <div className="p-4 md:p-8 flex flex-col gap-8">
                <div className="flex items-center space-x-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl border ${emergency.status === 'active' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                    (isDarkMode ? 'bg-blue-500/10 text-blue-400 border-blue-500/20' : 'bg-slate-100 text-slate-600 border-slate-200')
                    }`}>
                    {getStatusIcon(emergency.status)}
                  </div>
                  <div>
                    <div className={`text-[10px] uppercase tracking-widest font-bold opacity-40 ${isDarkMode ? 'text-blue-100' : classes.textSecondary}`}>Estatus de Alerta</div>
                    <div className={`text-lg font-bold ${isDarkMode ? 'text-white' : classes.textPrimary} uppercase tracking-tight`}>
                      {
                        ({
                          'active': 'Alerta Activa',
                          'attending': 'En Proceso',
                          'pending_confirmation': 'PENDIENTE',
                          'resolved': 'Resuelta',
                          'cancelled': 'Anulada'
                        } as Record<string, string>)[emergency.status] || 'PENDIENTE'
                      }
                    </div>
                  </div>
                </div>

                <div className={`grid grid-cols-2 gap-x-6 gap-y-5 pt-6 border-t ${isDarkMode ? 'border-blue-500/20' : 'border-slate-200/60'}`}>
                  <div>
                    <span className={`text-[9px] uppercase tracking-[0.2em] font-bold ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>Canal</span>
                    <div className={`font-semibold text-xs mt-0.5 ${isDarkMode ? 'text-white' : 'text-slate-700'}`}>{emergency.triggerType}</div>
                  </div>
                  <div>
                    <span className={`text-[9px] uppercase tracking-[0.2em] font-bold ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>Apertura</span>
                    <div className={`font-mono text-[11px] mt-0.5 ${isDarkMode ? 'text-white' : 'text-slate-700'}`}>{formatTime(emergency.activatedAt)}</div>
                  </div>
                  <div>
                    <span className={`text-[9px] uppercase tracking-[0.2em] font-bold ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>Última Ubic.</span>
                    <div className={`font-mono text-[11px] mt-0.5 ${isDarkMode ? 'text-white' : 'text-slate-700'}`}>{formatTime(emergency.lastLocationUpdate)}</div>
                  </div>
                  {emergency.status !== 'active' && (
                    <div>
                      <span className={`text-[9px] uppercase tracking-[0.2em] font-bold ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>Cierre</span>
                      <div className={`font-mono text-[11px] mt-0.5 ${isDarkMode ? 'text-white' : 'text-slate-700'}`}>{formatTime(emergency.resolvedAt || emergency.cancelledAt || '')}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Ubicación Geográfica - Sobrio y Desplegable */}
            {emergency.location && (
              <div className="flex flex-col gap-4">
                <div 
                  className="flex items-center justify-between border-b pb-3 border-slate-200/50 cursor-pointer group/header"
                  onClick={() => toggleSection('location')}
                >
                  <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center group ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
                    <span className={`mr-2 transition-transform duration-300 ${expandedSections.location ? 'rotate-0' : '-rotate-90'}`}>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
                    </span>
                    <span className="mr-2 opacity-70">📍</span> Ubicación de la Emergencia
                    <CopyButton 
                      text={`${emergency.location.latitude.toFixed(6)}, ${emergency.location.longitude.toFixed(6)}\n${typeof emergency.location.address === 'object' ? emergency.location.address?.fullAddress || emergency.location.address?.referencePoint : emergency.location.address}`} 
                      label="Copiar Ubicación" 
                    />
                  </h3>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsMapExpanded(!isMapExpanded);
                      }}
                      className={`text-[10px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full transition-all border ${isMapExpanded
                        ? 'bg-slate-900 text-white border-slate-800'
                        : (isDarkMode ? 'bg-slate-900 text-blue-400 border-blue-900/60' : 'bg-slate-50 text-slate-700 border-slate-200')
                        } hover:scale-105 active:scale-95 shadow-sm font-bold`}
                    >
                      {isMapExpanded ? 'Ocultar Mapa' : 'Visualizar Mapa'}
                    </button>
                  </div>
                </div>

                {expandedSections.location && (
                  <div className="flex flex-col gap-5 animate-in fade-in slide-in-from-top-2 duration-300">
                  {/* Mapa Desplegable */}
                  {isMapExpanded && (
                    <div className={`h-[320px] rounded-2xl overflow-hidden border ${isDarkMode ? 'border-blue-900/50' : 'border-slate-200'} shadow-inner relative z-10 animate-in fade-in slide-in-from-top-2 duration-300`}>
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
                            html: `<div class="w-8 h-8 rounded-full border-2 border-white ${emergency.status === 'pending_confirmation' ? 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.8)]' : 'bg-slate-950'} shadow-xl flex items-center justify-center text-xs">⚫</div>`,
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
                  <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-slate-50/10 border-slate-200'} p-8 rounded-3xl border flex flex-col gap-8`}>
                    {/* Fila: Coordenadas */}
                    <div className="pb-8 border-b border-slate-200">
                      <span className={`block text-[11px] font-bold uppercase mb-3 ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Geolocalización GPS</span>
                      <div className="flex flex-col gap-2">
                        <div className={`w-full text-[10px] font-mono px-3 py-1.5 rounded-md border flex justify-between items-center ${isDarkMode ? 'bg-white/5 text-white/40 border-white/10' : 'bg-slate-200/50 text-slate-600 border-slate-200'}`}>
                          <span className="uppercase font-bold">Latitud</span>
                          <span className={`font-black ${isDarkMode ? 'text-white' : 'text-slate-950'}`}>{emergency.location.latitude.toFixed(6)}</span>
                        </div>
                        <div className={`w-full text-[10px] font-mono px-3 py-1.5 rounded-md border flex justify-between items-center ${isDarkMode ? 'bg-white/5 text-white/40 border-white/10' : 'bg-slate-200/50 text-slate-600 border-slate-200'}`}>
                          <span className="uppercase font-bold">Longitud</span>
                          <span className={`font-black ${isDarkMode ? 'text-white' : 'text-slate-950'}`}>{emergency.location.longitude.toFixed(6)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Fila: Dirección */}
                    <div className="pb-6 border-b border-slate-200">
                      <span className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Punto de Referencia Exacto</span>
                      <div className={`text-xl md:text-2xl mt-2 leading-tight font-extrabold ${classes.textPrimary} tracking-tight`}>
                        {typeof emergency.location.address === 'object' && emergency.location.address !== null
                          ? (emergency.location.address.referencePoint || emergency.location.address.fullAddress || 'Localizando punto de referencia...')
                          : (typeof emergency.location.address === 'string' ? emergency.location.address : 'Buscando referencia...')}
                      </div>
                      <div className={`text-sm mt-1 font-bold ${isDarkMode ? 'text-blue-400/80' : 'text-slate-600'}`}>
                        {typeof emergency.location.address === 'object' && emergency.location.address !== null
                          ? `${emergency.location.address.neighborhood || 'Barrio N/A'}, ${emergency.location.address.city || 'Ciudad N/A'}`
                          : (emergency.userProfile?.neighborhood ? `${emergency.userProfile.neighborhood}, ${emergency.userProfile.city || ''}` : '')}
                      </div>
                      {typeof emergency.location.address === 'object' && emergency.location.address?.fullAddress && (
                        <div className={`text-[10px] mt-3 opacity-40 italic ${classes.textSecondary} max-w-md`}>
                          {emergency.location.address.fullAddress}
                        </div>
                      )}
                    </div>

                    {/* Fila: Ciudad y Zona (Formato Filas) */}
                    <div className="flex flex-col gap-8">
                      <div>
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Jurisdicción / Ciudad</span>
                        <div className={`text-base font-bold ${classes.textPrimary} mt-1 flex items-center gap-2`}>
                          <span>🏙️</span>
                          <span>
                            {typeof emergency.location.address === 'object' && emergency.location.address !== null
                              ? (emergency.location.address.city || emergency.userProfile?.city || 'Desconocida')
                              : (emergency.userProfile?.city || 'Identificando...')}
                          </span>
                        </div>
                      </div>
                      <div>
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Barrio / Zona</span>
                        <div className={`text-base font-bold ${classes.textPrimary} mt-1 flex items-center gap-2`}>
                          <span>📍</span>
                          <span>
                            {typeof emergency.location.address === 'object' && emergency.location.address !== null
                              ? (emergency.location.address.neighborhood || emergency.userProfile?.neighborhood || 'N/A')
                              : (emergency.userProfile?.neighborhood || 'N/A')}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

            {/* Perfil del Usuario - Estilo Técnico Monocromático */}
            {emergency.userProfile && Object.keys(emergency.userProfile).length > 0 && (
              <div className="flex flex-col gap-6">
                <div
                  className="flex items-center justify-between border-b pb-3 border-slate-200/50 cursor-pointer group/header"
                  onClick={() => toggleSection('userProfile')}
                >
                  <h3 className={`text-sm font-bold uppercase tracking-widest flex items-center group ${isDarkMode ? 'text-white/70' : classes.textPrimary}`}>
                    <span className={`mr-2 transition-transform duration-300 ${expandedSections.userProfile ? 'rotate-0' : '-rotate-90'}`}>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
                    </span>
                    <span className="mr-3 opacity-60">👤</span> Registro de Identidad Operativo
                    <CopyButton 
                      text={`${emergency.userProfile.fullName || emergency.userProfile.name || 'N/A'}\nCI: ${emergency.userProfile.documentNumber || 'N/A'}\nTel: ${emergency.userProfile.phoneNumber || 'N/A'}`} 
                      label="Copiar Datos de Identidad" 
                    />
                  </h3>
                </div>

                {expandedSections.userProfile && (
                  <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-slate-50 border-slate-200/60'} p-10 rounded-3xl shadow-sm border flex flex-col gap-10`}>
                      {/* Fila 1: Nombre */}
                      <div className="pb-8 border-b border-blue-900/20">
                        <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Nombre Completo del Usuario</span>
                        <span className={`text-2xl font-bold ${isDarkMode ? 'text-blue-50' : 'text-slate-950'} tracking-tight`}>
                          {emergency.userProfile.fullName ||
                            `${emergency.userProfile.firstName || ''} ${emergency.userProfile.lastName || ''}`.trim() ||
                            emergency.userProfile.name ||
                            'Nombre no registrado'}
                        </span>
                      </div>

                      {/* Fila 2: Documento y Teléfono (Formato Filas) */}
                      <div className="flex flex-col gap-8 pb-8 border-b border-slate-200/60">
                        <div>
                          <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Documento (CI)</span>
                          <span className={`text-2xl font-mono font-bold ${isDarkMode ? 'text-blue-400' : 'text-slate-950'}`}>
                            {emergency.userProfile.documentNumber || emergency.userProfile.dni || 'N/A'}
                          </span>
                        </div>
                        <div>
                          <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Móvil Principal</span>
                          <span className={`text-2xl font-mono font-bold ${isDarkMode ? 'text-blue-50' : 'text-slate-950'}`}>
                            {emergency.userProfile.phoneNumber || emergency.userProfile.phone || 'N/A'}
                          </span>
                        </div>
                      </div>

                      {/* Fila 3: Email */}
                      <div className="pb-8 border-b border-blue-900/20">
                        <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Correo Electrónico</span>
                        <span className={`text-sm font-bold ${isDarkMode ? 'text-blue-300' : classes.textPrimary} break-all flex items-center gap-2`}>
                          <span>✉️</span>
                          <span className="truncate">{emergency.userProfile.email || 'N/A'}</span>
                        </span>
                      </div>

                      {/* Fila 4: Telemetría */}
                      <div className="pt-2">
                        <span className={`block text-[11px] font-bold uppercase mb-3 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Telemetría Dispositivo</span>
                        <div className="flex flex-col gap-2">
                          <div className={`w-full text-[10px] font-mono px-3 py-1.5 rounded-md border flex justify-between items-center ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-white text-slate-700 border-slate-300 shadow-sm'}`}>
                            <span className="opacity-60 uppercase">Estado Batería</span>
                            <span className="font-bold text-slate-950">🔋 94%</span>
                          </div>
                          <div className={`w-full text-[10px] font-mono px-3 py-1.5 rounded-md border flex justify-between items-center ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-white text-slate-700 border-slate-300 shadow-sm'}`}>
                            <span className="opacity-60 uppercase">Conexión Red</span>
                            <span className="font-bold text-slate-950">📶 4G/LTE</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Contacto de Auxilio - Reducir color */}
                    {(emergency.userProfile.emergencyContactName || emergency.userProfile.emergencyContactPhone) && (
                      <div className={`p-8 rounded-3xl border ${isDarkMode ? 'bg-blue-950/10 border-blue-900/40' : 'bg-slate-50 border-slate-200'} flex flex-col md:flex-row md:items-center justify-between gap-8 mt-4 shadow-sm`}>
                        <div className="flex items-center space-x-6">
                          <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl ${isDarkMode ? 'bg-blue-500/10' : 'bg-slate-100'}`}>
                            🛡️
                          </div>
                          <div>
                            <div className={`text-[11px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Contacto de Auxilio Registrado</div>
                            <div className={`text-xl font-bold ${classes.textPrimary}`}>{emergency.userProfile.emergencyContactName}</div>
                          </div>
                        </div>
                        <div className={`px-10 py-4 rounded-2xl text-2xl font-mono font-bold border ${isDarkMode ? 'bg-slate-950 text-white border-blue-900/60 shadow-2xl' : 'bg-white ' + classes.textPrimary + ' border-slate-200'}`}>
                          {emergency.userProfile.emergencyContactPhone}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Perfil Médico - Formato Filas Técnicas */}
            {emergency.medicalProfile && Object.keys(emergency.medicalProfile).length > 0 && (
              <div className="flex flex-col gap-6">
                <div 
                  className="flex items-center justify-between border-b pb-3 border-slate-200/50 cursor-pointer group/header"
                  onClick={() => toggleSection('medicalProfile')}
                >
                  <h3 className={`text-sm font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
                    <span className={`mr-2 transition-transform duration-300 ${expandedSections.medicalProfile ? 'rotate-0' : '-rotate-90'}`}>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
                    </span>
                    <span className="mr-3 opacity-60">🏥</span> Historial y Perfil Médico
                  </h3>
                </div>
                
                {expandedSections.medicalProfile && (
                  <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-slate-50 border-slate-200/60'} p-10 rounded-3xl border flex flex-col gap-8 shadow-sm`}>
                      {/* Fila: Tipo de Sangre y Alergias Críticas */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 pb-8 border-b border-slate-200/60">
                        <div className={`p-6 rounded-2xl border ${isDarkMode ? 'bg-red-500/5 border-red-500/20' : 'bg-red-50 border-red-100'}`}>
                          <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Tipo de Sangre</span>
                          <span className={`text-3xl font-bold ${classes.textPrimary}`}>{emergency.medicalProfile.bloodType || 'N/A'}</span>
                        </div>
                        <div className={`p-6 rounded-2xl border ${isDarkMode ? 'bg-orange-500/5 border-orange-500/20' : 'bg-orange-50 border-orange-100'}`}>
                          <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Alergias Críticas</span>
                          <div className={`text-lg font-bold ${isDarkMode ? 'text-orange-400' : 'text-orange-700'}`}>
                            {emergency.medicalProfile.allergies || 'Ninguna registrada'}
                          </div>
                        </div>
                      </div>

                      {/* Fila: Condiciones y Medicamentos */}
                      <div className="space-y-8 pb-8 border-b border-slate-200/60">
                        <div>
                          <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Condiciones Médicas Preexistentes</span>
                          <p className={`text-lg font-bold leading-relaxed ${classes.textPrimary}`}>
                            {emergency.medicalProfile.medicalConditions || 'Sin condiciones reportadas'}
                          </p>
                        </div>
                        <div>
                          <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Medicamentos Actuales</span>
                          <p className={`text-lg font-medium ${classes.textSecondary}`}>
                            {emergency.medicalProfile.medications || 'No consume medicamentos'}
                          </p>
                        </div>
                      </div>

                      {/* Fila: Seguro y Doctor Operativo */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                        <div>
                          <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Seguro Médico</span>
                          <span className={`text-lg font-bold ${classes.textPrimary}`}>{emergency.medicalProfile.insuranceInfo || 'N/A'}</span>
                        </div>
                        <div className="lg:border-l lg:border-slate-200/60 lg:pl-10">
                          <span className={`block text-[11px] font-bold uppercase mb-1 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Médico de Referencia</span>
                          <div className={`text-lg font-bold ${classes.textPrimary}`}>{emergency.medicalProfile.doctorName || 'N/A'}</div>
                          <div className="text-base font-mono opacity-50">{emergency.medicalProfile.doctorContact}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Contactos de Emergencia */}
            {(emergency.contacts && emergency.contacts.length > 0) || emergency.userProfile?.emergencyContactName || emergency.userProfile?.emergencyContactPhone ? (
              <div className="flex flex-col gap-4">
                <div 
                  className="flex items-center justify-between border-b pb-3 border-slate-200/50 cursor-pointer group/header"
                  onClick={() => toggleSection('contacts')}
                >
                  <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
                    <span className={`mr-2 transition-transform duration-300 ${expandedSections.contacts ? 'rotate-0' : '-rotate-90'}`}>
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
                    </span>
                    <span className="mr-2 opacity-70">📱</span> Contactos de Emergencia
                  </h3>
                </div>

                {expandedSections.contacts && (
                  <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                    <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-slate-50/10 border-slate-200/60'} p-7 rounded-xl border flex flex-col gap-4 shadow-sm`}>

                      {/* Contacto de Emergencia del Perfil */}
                      {(emergency.userProfile?.emergencyContactName || emergency.userProfile?.emergencyContactPhone) && (
                        <div className={`${isDarkMode ? 'bg-blue-950/40 border-blue-800' : 'bg-slate-50 border-slate-200'} p-4 rounded-xl border`}>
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
                          <div className={`text-base ${classes.textSecondary} opacity-60`}>
                            No hay contactos de emergencia con teléfono válido
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {/* Notas de Cierre */}
            {emergency.resolutionNotes && (
              <div className="flex flex-col gap-4">
                <h3 className={`text-xs font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'} mb-4`}>
                  <span className="mr-2 opacity-70">📝</span> Notas de Cierre
                </h3>
                <div className={`${isDarkMode ? 'bg-blue-900/10 border-blue-900/40' : 'bg-slate-50 border-slate-200'} p-5 rounded-2xl border shadow-sm`}>
                  <p className={`text-base leading-relaxed ${classes.textPrimary}`}>{emergency.resolutionNotes}</p>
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
              <div 
                className="flex items-center justify-between border-b pb-3 border-slate-200/50 cursor-pointer group/header"
                onClick={() => toggleSection('chronology')}
              >
                <h3 className={`text-sm font-bold uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
                  <span className={`mr-2 transition-transform duration-300 ${expandedSections.chronology ? 'rotate-0' : '-rotate-90'}`}>
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
                  </span>
                  <span className="mr-3 opacity-60">⏳</span> Cronología de la Alerta
                </h3>
              </div>

              {expandedSections.chronology && (
                <div className="space-y-10 relative z-10 px-2 animate-in fade-in slide-in-from-top-2 duration-300">
                  {(() => {
                    const items: React.ReactNode[] = [];

                    // 1. Activación
                    items.push(
                      <ChronologyItem key="activation" isLast={!emergency.attendingAt && (!emergency.comments || emergency.comments.length === 0) && !emergency.resolvedAt && !emergency.cancelledAt}>
                        <div className="flex items-start space-x-5">
                          <div className={`w-[38px] h-[38px] rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-slate-950 border-blue-900/30 text-blue-500/80' : 'bg-white border-blue-100 text-blue-500 shadow-blue-50'}`}>
                            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                          </div>
                          <div className="pt-1 flex-1">
                            <div className="flex justify-between items-baseline gap-4 mb-0.5">
                              <div className={`text-[9px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/30' : 'text-slate-400'} truncate`}>Inicio de Alerta</div>
                              <div className={`text-xs font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>{formatTime(emergency.activatedAt)}</div>
                            </div>
                            <div className={`text-sm font-bold ${isDarkMode ? 'text-blue-50/90' : classes.textPrimary}`}>Alerta Activada</div>
                            <div className={`text-[10px] opacity-40 ${isDarkMode ? 'text-blue-300' : classes.textSecondary}`}>Vía {emergency.triggerType}</div>
                          </div>
                        </div>
                      </ChronologyItem>
                    );

                    // 2. Atención
                    if (emergency.attendingAt) {
                      items.push(
                        <ChronologyItem key="attending" isLast={(!emergency.comments || emergency.comments.length === 0) && !emergency.resolvedAt && !emergency.cancelledAt}>
                          <div className="flex items-start space-x-5">
                            <div className={`w-[38px] h-[38px] rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-slate-950 border-blue-900/30 text-blue-500/80' : 'bg-slate-50 border-slate-200 text-slate-600 shadow-none'}`}>
                              <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                            </div>
                            <div className="pt-1 flex-1">
                              <div className="flex justify-between items-baseline gap-4 mb-0.5">
                                <div className={`text-[9px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/30' : 'text-slate-400'} truncate`}>Respuesta / Atención</div>
                                <div className={`text-xs font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>{formatTime(emergency.attendingAt)}</div>
                              </div>
                              <div className={`text-sm font-bold ${isDarkMode ? 'text-blue-50/90' : classes.textPrimary}`}>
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
                            <div className="flex items-start space-x-5">
                              <div className={`w-[38px] h-[38px] rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-slate-950 border-blue-900/20 text-blue-500/30' : 'bg-slate-50 border-slate-200 text-slate-500 shadow-none'}`}>
                                <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                              </div>
                              <div className="pt-1 flex-1">
                                <div className="flex justify-between items-baseline gap-4 mb-0.5">
                                  <div className={`text-[9px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/30' : 'text-slate-400'} truncate`}>Gestión: @{comment.operator}</div>
                                  <div className={`text-xs font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>{formatTime(comment.timestamp)}</div>
                                </div>
                                <div className={`mt-2 py-3 px-4 rounded-xl border font-mono text-xs break-words whitespace-pre-wrap leading-relaxed shadow-sm
                                  ${isDarkMode
                                    ? 'bg-slate-950/20 border-white/5 text-white/70'
                                    : 'bg-slate-50 border-black/5 text-slate-700'}`}>
                                  {comment.text && comment.text.includes('RESPUESTA RÁPIDA:') ? (
                                    <>
                                      <span className={`font-black tracking-widest ${isDarkMode ? 'text-cyan-500/80' : 'text-slate-950'}`}>
                                        RESPUESTA RÁPIDA:
                                      </span>
                                      <br />
                                      <div className="mt-1 text-sm font-bold">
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
                          <div className="flex items-start space-x-5">
                            <div className={`w-[38px] h-[38px] rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${emergency.resolvedAt ? (isDarkMode ? 'bg-slate-950 border-green-900/30 text-green-500/80' : 'bg-white border-green-100 text-green-600 shadow-green-50') : (isDarkMode ? 'bg-slate-950 border-red-900/30 text-red-500/80' : 'bg-white border-red-100 text-red-600 shadow-red-50')}`}>
                              {emergency.resolvedAt ?
                                <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg> :
                                <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                              }
                            </div>
                            <div className="pt-1 flex-1">
                              <div className="flex justify-between items-baseline gap-4 mb-0.5">
                                <div className={`text-[9px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/30' : classes.textSecondary} truncate`}>Finalización</div>
                                <div className={`text-xs font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white/40' : classes.textSecondary}`}>
                                  {formatTime(emergency.resolvedAt || emergency.cancelledAt || '')}
                                </div>
                              </div>
                              <div className={`text-sm font-bold ${emergency.resolvedAt ? (isDarkMode ? 'text-green-400' : 'text-green-700') : (isDarkMode ? 'text-red-400' : 'text-red-700')}`}>
                                {emergency.resolvedAt ? 'Emergencia Resuelta' : 'Emergencia Anulada'}
                              </div>
                              <div className={`mt-2 py-3 px-4 rounded-xl border font-mono text-[11px] break-words whitespace-pre-wrap leading-relaxed shadow-sm
                                ${emergency.resolvedAt
                                  ? (isDarkMode ? 'bg-slate-950/20 border-green-500/20 text-white/70' : 'bg-green-50/20 border-green-600/10 ' + classes.textSecondary)
                                  : (isDarkMode ? 'bg-slate-950/20 border-red-500/20 text-white/70' : 'bg-red-50/20 border-red-600/10 ' + classes.textSecondary)
                                }`}>
                                {emergency.resolutionNotes || emergency.cancellationReason}
                              </div>
                            </div>
                          </div>
                        </ChronologyItem>
                      );
                    }

                    // Lógica de colapso inteligente y carga incremental
                    if (items.length > 5) {
                      const visibleItems = items.slice(0, chronologyLimit);
                      const remainingCount = items.length - chronologyLimit;
                      const showLast = items.length > chronologyLimit && chronologyLimit < items.length;

                      return (
                        <div ref={chronologyRef} className="space-y-10">
                          {visibleItems}
                          {remainingCount > 0 && (
                            <div className="relative py-2 flex justify-center animate-in fade-in slide-in-from-top-4 duration-500">
                              <div className={`absolute left-[18.5px] top-[-48px] bottom-[-24px] w-0 border-l-[1px] border-solid ${isDarkMode ? 'border-blue-500/10' : 'border-blue-600/10'} pointer-events-none z-0`}></div>
                              <button
                                onClick={() => setChronologyLimit(prev => prev + 5)}
                                className={`relative z-10 ml-[46px] self-start px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-md flex items-center gap-3 active:scale-95
                                  ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-blue-400 border border-blue-900/50' : 'bg-white hover:bg-slate-50 text-slate-900 border border-slate-200'}`}
                              >
                                <span className="relative flex h-2 w-2">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                </span>
                                <span>Ver {Math.min(remainingCount, 5)} eventos más...</span>
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
                              </button>
                            </div>
                          )}
                          {remainingCount <= 0 && items.length > 5 && (
                            <div className="relative py-2 flex justify-center">
                              <div className={`absolute left-[18.5px] top-[-48px] bottom-[-24px] w-0 border-l-[1px] border-solid ${isDarkMode ? 'border-blue-500/10' : 'border-blue-600/10'} pointer-events-none z-0`}></div>
                              <button
                                onClick={() => {
                                  setChronologyLimit(5);
                                  chronologyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                }}
                                className={`relative z-10 ml-[46px] self-start px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all shadow-sm flex items-center gap-2 
                                  ${isDarkMode ? 'bg-slate-900/60 hover:bg-slate-900 text-blue-400/50 border border-blue-900/20' : 'bg-slate-100/50 hover:bg-slate-200/50 text-slate-700/50 border border-slate-300/50'}`}
                              >
                                <span>Contraer historial</span>
                                <svg className="w-3 h-3 rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    }

                    return items;
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  </div>
  );
};

export default EmergencyDetailsModal;
