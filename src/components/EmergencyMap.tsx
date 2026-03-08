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

  // Efecto para centrado inicial
  useEffect(() => {
    if (emergencies.length > 0 && !initialized.current) {
      initialized.current = true;
      const validEmergencies = emergencies.filter(e =>
        e.location?.latitude && e.location?.longitude
      );

      if (validEmergencies.length > 0) {
        if (validEmergencies.length === 1) {
          const emergency = validEmergencies[0];
          map.setView([emergency.location.latitude, emergency.location.longitude], 18);
        } else {
          const group = L.featureGroup(
            validEmergencies.map(e =>
              L.marker([e.location.latitude, e.location.longitude])
            )
          );
          map.fitBounds(group.getBounds(), {
            padding: [15, 15],
            maxZoom: 18,
            animate: true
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
    const [position, setPosition] = useState<{ x: number, y: number } | null>(null);

    useEffect(() => {
      if (!emergency || !map) return;

      const updatePosition = () => {
        try {
          if (!emergency.location?.latitude || !emergency.location?.longitude) return;

          // Verificar que el mapa tenga un contenedor válido (evita errores de Leaflet)
          const container = map.getContainer();
          if (!container) return;

          const point = map.latLngToContainerPoint([emergency.location.latitude, emergency.location.longitude]);
          const rect = container.getBoundingClientRect();

          setPosition({
            x: rect.left + window.scrollX + point.x,
            y: rect.top + window.scrollY + point.y
          });
        } catch (error) {
          // Si hay error en la proyección (ej. mapa moviéndose/destruyéndose), ignorar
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
        className={`absolute z-[99999] pointer-events-auto transition-opacity duration-200 emergency-popup ${isDarkMode ? 'dark-leaflet-popup' : ''}`}
        style={{ left: position.x, top: position.y, transform: 'translate(-50%, calc(-100% - 25px))' }}
        onMouseEnter={() => {
          if (popupTimerRef.current) clearTimeout(popupTimerRef.current);
        }}
        onMouseLeave={() => {
          popupTimerRef.current = setTimeout(() => {
            setActivePopup(null);
          }, 300);
        }}
      >
        <div className={`p-3 min-w-[280px] rounded-xl ${classes.bgSecondary} shadow-2xl border border-white/5 backdrop-blur-md relative`}>
          {/* Header del Popup */}
          <div className="flex items-start justify-between mb-4 border-b border-white/10 pb-3">
            <div className="flex items-center space-x-2">
              <span className="text-2xl">{emergency.status === 'active' ? '🚨' : '📍'}</span>
              <div>
                <h4 className={`font-bold text-base ${classes.textPrimary} leading-none`}>
                  Emergencia #{emergency.id.split('_')[1]}
                </h4>
                <p className={`text-xs mt-1 ${classes.textSecondary}`}>{formatTime(emergency.activatedAt)}</p>
              </div>
            </div>
          </div>

          {/* Estado y Tiempo para Activas/Atendiendo */}
          {(emergency.status === 'active' || emergency.status === 'attending') && (
            <div className={`mb-4 px-3 py-2 ${isDarkMode ? 'bg-red-500/10 border-red-500/20' : 'bg-red-50 border-red-100'} border rounded-lg flex items-center justify-between`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider ${isDarkMode ? 'text-red-400/80' : 'text-red-500'}`}>T. Transcurrido</span>
              <span className="text-red-500 font-mono font-bold text-lg leading-none">
                <EmergencyTimer activatedAt={emergency.activatedAt} />
              </span>
            </div>
          )}

          {/* Resumen de Información */}
          <div className={`space-y-2 mb-4 text-sm p-3 rounded-xl border ${isDarkMode ? 'bg-black/20 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
            <div className="flex items-center">
              <span className={`text-[11px] uppercase font-bold ${classes.textTertiary} w-16 shrink-0`}>Tipo:</span>
              <span className={`font-semibold ${classes.textPrimary} truncate flex-1`}>
                {formatTriggerType(emergency.triggerType)}
              </span>
            </div>
            <div className="flex items-center">
              <span className={`text-[11px] uppercase font-bold ${classes.textTertiary} w-16 shrink-0`}>Estado:</span>
              <span className={`font-bold ${getStatusColor(emergency.status)} bg-transparent border-none p-0 text-sm flex-1`}>
                {getStatusText(emergency.status)}
              </span>
            </div>
          </div>

          {/* Detalles Usuario y Ubicación (Acordeón Simple / Sección) */}
          <div className={`space-y-2 mb-4 text-xs ${classes.textSecondary}`}>
            {emergency.userProfile?.name && (
              <div className="flex items-center space-x-2 truncate">
                <span className="opacity-70">👤</span>
                <span className={`font-medium ${classes.textPrimary} truncate`}>{emergency.userProfile.name}</span>
                {emergency.userProfile?.phone && (
                  <span className={`ml-auto font-mono ${classes.textTertiary}`}>{emergency.userProfile.phone}</span>
                )}
              </div>
            )}
            {emergency.location.address && (
              <div className="flex items-start space-x-2">
                <span className="opacity-70 mt-0.5">🗺️</span>
                <span className="truncate whitespace-normal line-clamp-2">
                  {typeof emergency.location.address === 'string'
                    ? emergency.location.address
                    : emergency.location.address.street || emergency.location.address.fullAddress || 'Dirección no disponible'}
                </span>
              </div>
            )}
          </div>

          {/* Botones de Acción Integrados */}
          <div className="flex items-center gap-2 mt-2 pt-3 border-t border-white/10">
            <button
              onClick={() => {
                setActivePopup(null);
                if (onManageEmergency) onManageEmergency(emergency);
              }}
              className="flex-1 bg-blue-500/90 hover:bg-blue-600 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-all shadow-sm flex items-center justify-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
              Gestionar
            </button>
          </div>

          {/* Triángulo inferior simulando popup */}
          <div className="absolute left-1/2 -bottom-2 w-4 h-4 border-b border-r border-white/10 transform -translate-x-1/2 rotate-45 shadow-sm" style={{ backgroundColor: isDarkMode ? '#1e293b' : 'white' }}></div>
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
