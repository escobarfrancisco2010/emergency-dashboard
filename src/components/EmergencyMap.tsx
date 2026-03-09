import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import ReactDOM from 'react-dom';
import L from 'leaflet';
import { Emergency } from '../services/WebSocketService';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';

// Fix para los iconos de Leaflet en React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Iconos personalizados para diferentes estados de emergencia
const createCustomIcon = (status: string, isActive: boolean = false) => {
  const getColor = (status: string) => {
    switch (status) {
      case 'active': return '#EF4444'; // Rojo
      case 'resolved': return '#10B981'; // Verde
      case 'cancelled': return '#6B7280'; // Gris
      case 'attending': return '#F97316'; // Naranja
      default: return '#9CA3AF'; // Gris claro
    }
  };

  const color = getColor(status);
  const size = isActive ? 40 : 30;
  const pulse = isActive ? 'animate-pulse' : '';

  return L.divIcon({
    html: `
      <div class="relative ${pulse}">
        <div class="w-${size / 4} h-${size / 4} rounded-full border-4 border-white shadow-lg flex items-center justify-center text-white font-bold text-xs" 
             style="background-color: ${color}; width: ${size}px; height: ${size}px;">
          ${status === 'active' ? '🚨' : status === 'resolved' ? '✅' : status === 'cancelled' ? '❌' : '👨‍⚕️'}
        </div>
        ${isActive ? `<div class="absolute -top-1 -left-1 w-${size / 4 + 2} h-${size / 4 + 2} rounded-full border-2 animate-ping" style="border-color: ${color}; width: ${size + 8}px; height: ${size + 8}px;"></div>` : ''}
      </div>
    `,
    className: 'custom-emergency-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2]
  });
};

// Componente para centrar el mapa automáticamente
const MapController: React.FC<{ emergencies: Emergency[], focusEmergencyId?: string | null, focusTrigger?: number }> = ({ emergencies, focusEmergencyId, focusTrigger }) => {
  const map = useMap();
  const initialized = useRef(false);

  // Efecto para ajustar el mapa a las emergencias visibles (incluyendo filtros)
  useEffect(() => {
    if (emergencies.length > 0) {
      const validEmergencies = emergencies.filter(e =>
        e.location?.latitude && e.location?.longitude
      );

      if (validEmergencies.length > 0) {
        if (validEmergencies.length === 1) {
          const emergency = validEmergencies[0];
          map.flyTo([emergency.location.latitude, emergency.location.longitude], 17, {
            duration: 1.5,
            animate: true
          });
        } else {
          const markers = validEmergencies.map(e =>
            L.marker([e.location.latitude, e.location.longitude])
          );
          const group = L.featureGroup(markers);
          map.fitBounds(group.getBounds(), {
            padding: [40, 40],
            maxZoom: 17,
            animate: true,
            duration: 1.5
          });
        }
      }
    }
  }, [emergencies, map]);

  // Efecto para enfocar una emergencia específica (desde Toast o Sidebar)
  useEffect(() => {
    if (focusEmergencyId) {
      // Buscar en todas las emergencias, no solo las válidas, pero verificar coords
      const emergency = emergencies.find(e => e.id === focusEmergencyId);
      if (emergency && emergency.location?.latitude && emergency.location?.longitude) {
        console.log(`🗺️ MAPA: Enfocando emergencia ${focusEmergencyId} en coords:`, [emergency.location.latitude, emergency.location.longitude]);

        // Pequeño delay para asegurar que el mapa esté listo y el contenedor redimensionado
        const timer = setTimeout(() => {
          map.flyTo(
            [emergency.location.latitude, emergency.location.longitude],
            18,
            {
              duration: 1.5,
              easeLinearity: 0.25,
              animate: true
            }
          );
        }, 100);

        return () => clearTimeout(timer);
      } else {
        console.warn(`⚠️ MAPA: No se pudo enfocar ${focusEmergencyId} - No encontrada o sin coordenadas`);
      }
    }
  }, [focusEmergencyId, focusTrigger, emergencies, map]);

  return null;
};

interface EmergencyMapProps {
  emergencies: Emergency[];
  onEmergencySelect?: (emergency: Emergency) => void;
  onManageEmergency?: (emergency: Emergency) => void;
  className?: string;
  height?: string;
  focusEmergencyId?: string | null;
  focusTrigger?: number; // Nuevo: para forzar re-enfoque
}

const EmergencyTimer: React.FC<{ activatedAt: string }> = ({ activatedAt }) => {
  const [elapsed, setElapsed] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const activated = new Date(activatedAt);
      const diff = Math.max(0, now.getTime() - activated.getTime());
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setElapsed(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [activatedAt]);

  return <>{elapsed}</>;
};

const EmergencyMap: React.FC<EmergencyMapProps> = ({
  emergencies,
  onEmergencySelect,
  onManageEmergency,
  className = '',
  height = '500px',
  focusEmergencyId,
  focusTrigger = 0
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);
  const [activePopup, setActivePopup] = useState<Emergency | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([-25.2637, -57.5759]); // Asunción, Paraguay
  const [mapZoom, setMapZoom] = useState(12);

  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const popupTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleMarkerMouseOver = (emergency: Emergency) => {
    if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
    setActivePopup(emergency);
  };

  const handleMarkerMouseOut = () => {
    popupTimerRef.current = setTimeout(() => {
      setActivePopup(null);
    }, 300); // 300ms de gracia para entrar al popup
  };

  const handleLocateMe = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          if (mapRef.current) {
            mapRef.current.flyTo([latitude, longitude], 15, { duration: 1.5 });
          }
        },
        (error) => {
          console.error("Error al obtener ubicación:", error);
        }
      );
    }
  };

  const handleNativeFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch((err) => {
        console.error(`Error al intentar activar pantalla completa: ${err.message}`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  // Filtrar emergencias con ubicación válida - Memoizado para evitar recreaciones en cada render (hover)
  const validEmergencies = useMemo(() => emergencies.filter(emergency =>
    emergency.location?.latitude &&
    emergency.location?.longitude &&
    !isNaN(emergency.location.latitude) &&
    !isNaN(emergency.location.longitude)
  ), [emergencies]);

  const handleMarkerClick = (emergency: Emergency) => {
    setSelectedEmergency(emergency);
    if (onEmergencySelect) {
      onEmergencySelect(emergency);
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'active': return 'Activa';
      case 'resolved': return 'Resuelta';
      case 'cancelled': return 'Cancelada';
      case 'attending': return 'En Atención';
      default: return status;
    }
  };

  const formatTriggerType = (type: string) => {
    if (!type) return 'Desconocido';
    // Corrección de problemas de codificación comunes para "Boton de panico"
    let formatted = type;
    if (/bot[oÃ³\u00f3]n/i.test(formatted) || /p[aÃ¡\u00e1]nico/i.test(formatted)) {
      return 'Botón de pánico';
    }
    return formatted;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'resolved': return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'cancelled': return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
      case 'attending': return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      default: return 'text-slate-300 bg-slate-500/10 border-slate-500/20';
    }
  };

  // Componente interno para repintar el mapa cuando su contenedor padre cambie de tamaño
  const ResizeMap = () => {
    const map = useMap();
    useEffect(() => {
      let isMounted = true;

      const handleResize = () => {
        if (isMounted && map) {
          try {
            map.invalidateSize();
          } catch (e) {
            // Silenciar errores si el mapa ya no es válido
          }
        }
      };

      const timer = setTimeout(handleResize, 150);

      const observer = new ResizeObserver(() => {
        if (isMounted) {
          window.requestAnimationFrame(handleResize);
        }
      });

      const container = map.getContainer();
      if (container) {
        observer.observe(container);
      }

      return () => {
        isMounted = false;
        clearTimeout(timer);
        observer.disconnect();
      };
    }, [map]);
    return null;
  };

  const PortalHoverPopup = ({ emergency }: { emergency: Emergency }) => {
    const map = useMap();
    const [position, setPosition] = useState<{ x: number, y: number, isFlipped: boolean, translateX: string, arrowLeft: string } | null>(null);

    useEffect(() => {
      if (!emergency || !map) return;

      const updatePosition = () => {
        try {
          if (!emergency.location?.latitude || !emergency.location?.longitude) return;

          const container = map.getContainer();
          if (!container) return;

          const point = map.latLngToContainerPoint([emergency.location.latitude, emergency.location.longitude]);
          const rect = container.getBoundingClientRect();

          // Dimensiones aproximadas del popup
          const popupHeight = 310;
          const popupWidth = 320;
          const padding = 20;

          // 1. Colisiones VERTICALES (Arriba y Abajo)
          // `isUp`: si true, se muestra hacia arriba del punto. Si false, se muestra hacia abajo.
          // Por defecto queremos mostrar hacia arriba (isUp = true).
          let isUp = true;

          // Si no hay suficiente espacio arriba, lo volcamos hacia abajo.
          if (point.y < popupHeight + padding) {
            isUp = false;
          }

          // Si estábamos por mostrarlo hacia abajo (porque no había espacio arriba, o si el diseño lo mandaba),
          // verificamos si se va a recortar por el borde inferior. 
          // Si choca abajo, y además hacia arriba todavía queda ALGO de espacio razonable (incluso si está apretadillo), forzamos hacia arriba.
          if (!isUp && (point.y + popupHeight + padding) > rect.height) {
            isUp = true;
          }

          // 2. Colisiones HORIZONTALES (Izquierda y Derecha)
          let translateX = '-50%';
          let arrowLeft = '50%';

          // Margen de seguridad extra conservador para el borde derecho
          const safeRightMargin = 220;

          if (point.x < (popupWidth / 2) + padding) {
            // Choca izquierdo: empujar la caja a la derecha casi por completo
            translateX = '-5%';
            arrowLeft = '5%';
          } else if (point.x > rect.width - (popupWidth / 2) - safeRightMargin) {
            // Choca derecho extremo: ¡Empujar el popup totalmente fuera del eje y un poco más! (-105%)
            translateX = '-105%';
            arrowLeft = '95%'; // Mantenemos la flechita un poco contenida para que no se salga de la tarjeta
          }

          setPosition({
            x: rect.left + window.scrollX + point.x,
            y: rect.top + window.scrollY + point.y,
            isFlipped: !isUp, // Mantenemos la prop "isFlipped" anterior, donde "true" significa "volteado hacia abajo"
            translateX,
            arrowLeft
          });
        } catch (error) {
          console.debug('Error actualizando posición de popup:', error);
        }
      };

      updatePosition();
      map.on('move', updatePosition);
      map.on('zoom', updatePosition);
      return () => {
        map.off('move', updatePosition);
        map.off('zoom', updatePosition);
      };
    }, [map, emergency]);

    if (!position) return null;

    return ReactDOM.createPortal(
      <div
        className={`fixed z-[999999] pointer-events-auto transition-all duration-300 animate-fade-in`}
        style={{
          left: position.x,
          top: position.y,
          transform: position.isFlipped ? `translate(${position.translateX}, 35px)` : `translate(${position.translateX}, calc(-100% - 35px))`
        }}
        onMouseEnter={() => {
          if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
        }}
        onMouseLeave={() => {
          popupTimerRef.current = setTimeout(() => {
            setActivePopup(null);
          }, 300);
        }}
      >
        <div className={`rounded-full sm:rounded-2xl ${isDarkMode ? 'bg-slate-900/80 border-white/10' : 'bg-white/90 border-slate-200'} backdrop-blur-2xl border shadow-2xl relative overflow-hidden group`}>
          {/* Ghost Glass Overlay Pattern */}
          <div className="absolute inset-0 opacity-[0.05] pointer-events-none technical-mesh"></div>

          {/* Shine effect animation (Solo en móvil para no oscurecer/distraer en monitor) */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden md:hidden">
            <div className="absolute top-0 -left-full w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent animate-shine"></div>
          </div>

          {/* VISTA MÓVIL/TABLET: Una sola línea horizontal (Lindo y Delgado) */}
          <div className="flex md:hidden items-center gap-2.5 p-1.5 px-3 min-w-[220px] relative z-10">
            <div className={`flex items-center justify-center w-5 h-5 rounded-full ${emergency.status === 'active' ? 'bg-red-500 animate-pulse' : 'bg-blue-500'} text-white text-[10px]`}>
              🚨
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="text-red-500 font-mono font-black text-xs leading-none">
                <EmergencyTimer activatedAt={emergency.activatedAt} />
              </span>
              <span className="text-[9px] font-mono opacity-40 font-bold uppercase tracking-widest">
                {emergency.id.split('-')[0].toUpperCase()}
              </span>
            </div>

            <div className="flex-1"></div>

            <button
              onClick={() => {
                setActivePopup(null);
                if (onManageEmergency) onManageEmergency(emergency);
              }}
              className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-all active:scale-95"
            >
              GO
            </button>
          </div>

          {/* VISTA DESKTOP: Estructura original Multi-línea (Solo en MD y superior) */}
          <div className="hidden md:block p-4 min-w-[320px] relative z-10">
            {/* Top Border Reflection */}
            <div className="absolute top-0 left-4 right-4 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>

            {/* Header del Popup */}
            <div className="flex items-start justify-between mb-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl ${emergency.status === 'active' ? 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.4)]' : 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.4)]'} text-white`}>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className={`font-black text-xs uppercase tracking-[0.2em] font-mono ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {emergency.id.split('-')[0].toUpperCase()}
                    </h4>
                    {emergency.status === 'active' && (
                      <span className="flex h-1.5 w-1.5 rounded-full bg-red-500 animate-ping"></span>
                    )}
                  </div>
                  <p className={`text-[10px] mt-0.5 font-mono opacity-50 font-bold uppercase`}>{formatTime(emergency.activatedAt)}</p>
                </div>
              </div>
            </div>

            {/* Estado y Tiempo */}
            {(emergency.status === 'active' || emergency.status === 'attending') && (
              <div className={`mb-3 px-3 py-2 ${isDarkMode ? 'bg-red-500/10 border-red-500/20' : 'bg-red-50 border-red-100'} border rounded-xl flex items-center justify-between`}>
                <span className={`text-[9px] font-black uppercase tracking-wider ${isDarkMode ? 'text-red-400/80' : 'text-red-600'}`}>LIFE_TIME</span>
                <span className="text-red-500 font-mono font-black text-lg leading-none">
                  <EmergencyTimer activatedAt={emergency.activatedAt} />
                </span>
              </div>
            )}

            {/* Resumen Técnico */}
            <div className={`space-y-2 mb-3 text-[11px] p-3 rounded-xl border backdrop-blur-md ${isDarkMode ? 'bg-black/30 border-white/5' : 'bg-white/40 border-slate-200'}`}>
              <div className="flex items-center justify-between">
                <span className={`uppercase font-black opacity-40 font-mono tracking-tighter`}>TRIGGER</span>
                <span className={`font-black ${isDarkMode ? 'text-blue-400' : 'text-blue-600'} uppercase tracking-widest bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/10 text-right`}>
                  {formatTriggerType(emergency.triggerType).replace(/ /g, '_').toUpperCase()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className={`uppercase font-black opacity-40 font-mono tracking-tighter`}>STATUS_ID</span>
                <span className={`font-black ${getStatusColor(emergency.status)} bg-transparent border-none p-0 flex-1 text-right uppercase tracking-wider`}>
                  {getStatusText(emergency.status)}
                </span>
              </div>
            </div>

            {/* Detalles Usuario y Ubicación */}
            <div className="space-y-2.5 mb-4 text-xs p-1">
              {emergency.userProfile?.name && (
                <div className="flex items-center gap-3">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-black border ${isDarkMode ? 'bg-slate-800/50 border-white/10 text-white' : 'bg-slate-100 border-slate-200 text-slate-800'}`}>
                    {(emergency.userProfile.fullName || emergency.userProfile.name || '?')[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className={`text-[12px] font-bold truncate ${classes.textPrimary}`}>
                      {emergency.userProfile.fullName || emergency.userProfile.name || 'ANONYMOUS_OPERATOR'}
                    </div>
                  </div>
                </div>
              )}

              {emergency.location.address && (
                <div className="flex items-start gap-2 pt-1">
                  <svg className="w-3.5 h-3.5 text-red-500/70 shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                  </svg>
                  <span className={`text-[11px] leading-relaxed font-medium ${classes.textSecondary} line-clamp-2`}>
                    {typeof emergency.location.address === 'string'
                      ? emergency.location.address
                      : emergency.location.address.street || emergency.location.address.fullAddress || 'UNNAMED_LOCATION'}
                  </span>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                setActivePopup(null);
                if (onManageEmergency) onManageEmergency(emergency);
              }}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white px-3 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-[0_0_20px_rgba(37,99,235,0.3)] hover:shadow-[0_0_30px_rgba(37,99,235,0.5)] flex items-center justify-center gap-2"
            >
              ACCESS_CONSOLE
            </button>
          </div>

          {/* Triángulo indicador (Flip dinámico y Horizontal) */}
          <div
            className={`absolute w-4 h-4 transform -translate-x-1/2 rotate-45 z-0 ${position.isFlipped ? '-top-2 border-t border-l' : '-bottom-2 border-b border-r'} ${isDarkMode ? 'bg-slate-900 border-white/10' : 'bg-white border-slate-200'}`}
            style={{ left: position.arrowLeft }}
          ></div>
        </div>
      </div>,
      document.body
    );
  };

  return (
    <div ref={containerRef} className={`${className} flex flex-col relative w-full h-full min-h-[400px]`}>
      {/* Contenedor del Mapa */}
      <div className="relative w-full flex-1">
        {/* Controles Navigacionales Flotantes */}
        <div className="absolute top-4 right-4 z-[400] flex flex-col space-y-3">
          <button
            onClick={handleLocateMe}
            className={`p-3 rounded-xl shadow-xl border backdrop-blur-sm transition-all duration-200 hover:scale-105 flex items-center justify-center ${isDarkMode ? 'bg-slate-800/80 border-slate-600 text-white hover:bg-slate-700' : 'bg-white/90 border-slate-300 text-slate-700 hover:bg-white'
              }`}
            title="Mi Ubicación"
          >
            <span className="text-xl leading-none">📍</span>
          </button>

          <button
            onClick={handleNativeFullscreen}
            className={`p-3 rounded-xl shadow-xl border backdrop-blur-sm transition-all duration-200 hover:scale-105 flex items-center justify-center ${isDarkMode ? 'bg-slate-800/80 border-slate-600 text-white hover:bg-slate-700' : 'bg-white/90 border-slate-300 text-slate-700 hover:bg-white'
              }`}
            title="Pantalla Completa Nativa"
          >
            <span className="text-xl leading-none">🖥️</span>
          </button>
        </div>

        <MapContainer
          ref={mapRef}
          center={mapCenter}
          zoom={mapZoom}
          maxZoom={20}
          style={{ height: '100%', width: '100%' }}
          className="emergency-map"
        >
          <TileLayer
            url={isDarkMode
              ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              : "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
            }
            maxZoom={20}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          />

          <MapController
            emergencies={validEmergencies}
            focusEmergencyId={focusEmergencyId}
            focusTrigger={focusTrigger}
          />
          <ResizeMap />

          {validEmergencies.map((emergency) => (
            <Marker
              key={emergency.id}
              position={[emergency.location.latitude, emergency.location.longitude]}
              icon={createCustomIcon(emergency.status, emergency.status === 'active' || emergency.status === 'attending')}
              eventHandlers={{
                mouseover: () => handleMarkerMouseOver(emergency),
                mouseout: () => handleMarkerMouseOut(),
                click: () => handleMarkerClick(emergency)
              }}
            />
          ))}

          {activePopup && <PortalHoverPopup emergency={activePopup} />}
        </MapContainer>
      </div>

    </div>
  );
};

export default EmergencyMap;
