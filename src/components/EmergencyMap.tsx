import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMap, Tooltip } from 'react-leaflet';
import ReactDOM from 'react-dom';
import L from 'leaflet';
import { Emergency } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { getThemeClasses } from '../utils/themeUtils';
import MarkerClusterGroup from 'react-leaflet-cluster';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

// Fix para los iconos de Leaflet en React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Iconos personalizados para diferentes estados de emergencia
const createCustomIcon = (status: string, isActive: boolean = false, id: string = "", needsReinforcements: boolean = false) => {
  const getColor = (status: string) => {
    switch (status) {
      case 'active': return '#EF4444'; // Rojo 
      case 'resolved': return '#10B981'; // Verde
      case 'cancelled': return '#6B7280'; // Gris
      case 'attending': return '#F97316'; // Naranja
      case 'pending_confirmation': return '#06b6d4'; // Cian
      default: return '#9CA3AF'; // Gris claro
    }
  };

  const getTailwindColorClass = (status: string) => {
    switch (status) {
      case 'active': return 'red-500';
      case 'resolved': return 'green-500';
      case 'cancelled': return 'slate-500';
      case 'attending': return 'orange-500';
      case 'pending_confirmation': return 'cyan-500';
      default: return 'slate-400';
    }
  };

  const isPending = status === 'pending_confirmation';
  const color = getColor(status);
  const twColor = getTailwindColorClass(status);
  const isPriority = isActive || needsReinforcements;
  const size = isPriority ? 32 : 24;
  const borderColor = '#ffffff';

  // El efecto radar se activa para todos los estados para mantener consistencia visual
  const hasRadar = true;

  return L.divIcon({
    html: `
      <div class="relative flex items-center justify-center">
        <!-- Efecto Radar (Ondas Concéntricas) -->
        ${hasRadar ? `
          <div class="absolute inset-0 rounded-full border-2 animate-radar-1 pointer-events-none" style="border-color: ${color};"></div>
          <div class="absolute inset-0 rounded-full border-2 animate-radar-2 pointer-events-none" style="border-color: ${color};"></div>
          <div class="absolute inset-0 rounded-full border-2 animate-radar-3 pointer-events-none" style="border-color: ${color};"></div>
        ` : ''}
        
        <!-- Punto Central -->
        <div class="rounded-full shadow-2xl flex items-center justify-center z-20 transition-all duration-500 transform ${isActive ? 'scale-110' : 'scale-100'}" 
             style="background-color: ${color}; width: ${size}px; height: ${size}px; border: 3px solid ${borderColor}; box-shadow: 0 0 20px ${color}80;">
             <div class="w-2.5 h-2.5 bg-white rounded-full opacity-90 shadow-inner"></div>
        </div>

        ${isPending ? `<div class="absolute inset-0 rounded-full border-4 border-cyan-400/30 animate-pulse scale-150"></div>` : ''}
      </div>
    `,
    className: 'custom-emergency-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    status,
    emergencyId: id,
    needsReinforcements
  } as any);
};

// Componente para centrar el mapa automáticamente
const MapController: React.FC<{
  emergencies: Emergency[],
  focusEmergencyId?: string | null,
  focusTrigger?: number,
  clusterGroupRef?: React.RefObject<any>,
  setLockedClusterId?: (id: number | null) => void,
  isTacticalMode?: boolean
}> = ({ emergencies, focusEmergencyId, focusTrigger, clusterGroupRef, setLockedClusterId, isTacticalMode }) => {
  const map = useMap();
  const initializedRef = useRef(false);
  const lastTriggerRef = useRef<number>(0);

  // Efecto para ajustar el mapa a las emergencias visibles (CENTRO INICIAL - SOLO UNA VEZ)
  useEffect(() => {
    if (emergencies.length > 0 && !initializedRef.current) {
      const validEmergencies = emergencies.filter(e =>
        e.location?.latitude && e.location?.longitude
      );

      if (validEmergencies.length > 0) {
        initializedRef.current = true;
        const markers = validEmergencies.map(e =>
          L.marker([e.location.latitude, e.location.longitude])
        );
        const group = L.featureGroup(markers);
        map.fitBounds(group.getBounds(), {
          padding: [50, 50],
          maxZoom: 16,
          animate: true,
          duration: 1.5
        });
      }
    }
  }, [emergencies, map]);

  // Efecto para enfocar una emergencia específica o encuadrar grupo (desde Cards, Toast o Sidebar)
  useEffect(() => {
    // Solo actuamos si hay una petición de foco manual (via trigger)
    if (focusTrigger !== undefined && focusTrigger !== lastTriggerRef.current) {
      lastTriggerRef.current = focusTrigger;

      if (focusEmergencyId) {
        // ENFOQUE INDIVIDUAL
        const emergency = emergencies.find(e => e.id === focusEmergencyId);
        if (emergency && emergency.location?.latitude && emergency.location?.longitude) {

          const performFocus = () => {
            const latLng = L.latLng(emergency.location.latitude, emergency.location.longitude);
            const tacticalZoom = 17;
            const standardZoom = 18;
            const targetZoom = isTacticalMode ? tacticalZoom : standardZoom;

            const applyFlyTo = (targetLatLng: L.LatLng, zoom: number) => {
              const mapSize = map.getSize();
              const sidebarWidth = 80; // Ancho fijo del sidebar izquierdo
              
              // El modal ocupa 32vw. Calculamos en píxeles.
              const modalWidth = (window.innerWidth * 0.32);
              
              // El área ocupada a la derecha es el modal + el margen del panel de acciones si aplica
              // Pero el panel de acciones está "encima" o posicionado relativamente al modal.
              // Simplificamos: El área libre es desde el Sidebar hasta donde empieza el Modal.
              const rightPanelArea = modalWidth;
              
              // Calculamos el centro visual (centro del espacio entre sidebar y paneles derecha)
              const availableWidth = mapSize.x - sidebarWidth - rightPanelArea;
              const visualCenterPx = sidebarWidth + (availableWidth / 2);
              
              // El centro real de la pantalla (donde Leaflet centra por defecto)
              const screenCenterPx = mapSize.x / 2;
              
              // El desplazamiento necesario para que el punto real (screenCenter) 
              // se mueva a la posición visual deseada
              const pixelOffset = screenCenterPx - visualCenterPx;

              const targetPoint = map.project(targetLatLng, zoom);
              const offsetPoint = targetPoint.add([pixelOffset, 0]);
              const centerLatLng = map.unproject(offsetPoint, zoom);

              map.flyTo(centerLatLng, zoom, {
                duration: 1.5,
                easeLinearity: 0.25,
                animate: true
              });
            };

            // Si estamos en modo táctico, no usamos lógica de clusters para evitar errores de Leaflet.markercluster
            if (isTacticalMode) {
              applyFlyTo(latLng, tacticalZoom);
              return;
            }

            // Lógica para modo general (con clusters)
            if (clusterGroupRef?.current) {
              const markers = clusterGroupRef.current.getLayers();
              const targetMarker = markers.find((m: any) =>
                m.options?.icon?.options?.emergencyId === focusEmergencyId
              );

              if (targetMarker) {
                applyFlyTo(latLng, tacticalZoom);
                setTimeout(() => {
                  if (clusterGroupRef.current) {
                    const parent = clusterGroupRef.current.getVisibleParent(targetMarker);
                    if (parent && parent.spiderfy) {
                      parent.spiderfy();
                      if (setLockedClusterId) {
                        setLockedClusterId(L.stamp(parent));
                        clusterGroupRef.current._spiderfyLocked = true;
                      }
                    }
                  }
                }, 1600);
                return;
              }
            }

            applyFlyTo(latLng, targetZoom);
          };

          const timer = setTimeout(performFocus, 200);
          return () => clearTimeout(timer);
        }
      } else {
        // ENCUADRE DE CATEGORÍA (Cards)
        const validEmergencies = emergencies.filter(e =>
          e.location?.latitude && e.location?.longitude
        );

        if (validEmergencies.length > 0) {
          const markers = validEmergencies.map(e =>
            L.marker([e.location.latitude, e.location.longitude])
          );
          const group = L.featureGroup(markers);
          map.fitBounds(group.getBounds(), {
            padding: [70, 70],
            maxZoom: 16,
            animate: true,
            duration: 1.5
          });
        }
      }
    }
  }, [focusEmergencyId, focusTrigger, emergencies, map, clusterGroupRef, isTacticalMode, setLockedClusterId]);

  // Nuevo: Limitar la navegación para no perder el foco del punto en modo táctico
  useEffect(() => {
    if (isTacticalMode) {
      // Forzar recalcular tamaño por si hubo cambios de layout
      map.invalidateSize();

      if (focusEmergencyId) {
        const emergency = emergencies.find(e => e.id === focusEmergencyId);
        if (emergency && emergency.location?.latitude && emergency.location?.longitude) {
          const center = L.latLng(emergency.location.latitude, emergency.location.longitude);

          // Configurar maxBounds dinámicos un poco más amplios para permitir el offset de cámara
          const offset = 0.05; // Aprox 5km para mayor libertad táctica
          const bounds = L.latLngBounds(
            [center.lat - offset, center.lng - offset],
            [center.lat + offset, center.lng + offset]
          );

          map.setMaxBounds(bounds);
        }

        // Al salir del modo tactico o cambiar de emergencia, limpiamos los limites
        return () => {
          map.setMaxBounds(null as any);
          map.setMinZoom(undefined as any);
        };
      }
    } else {
      map.setMaxBounds(null as any);
    map.setMinZoom(undefined as any);
    }
  }, [isTacticalMode, focusEmergencyId, emergencies, map]);

  return null;
};

// Componente para el degradado/vignette que no cubra los marcadores
const VignetteOverlay: React.FC<{ isDarkMode: boolean, isTacticalMode: boolean }> = ({ isDarkMode, isTacticalMode }) => {
  const map = useMap();
  
  useEffect(() => {
    // Creamos un pane personalizado si no existe
    if (!map.getPane('vignette')) {
      map.createPane('vignette');
      const pane = map.getPane('vignette');
      if (pane) {
        pane.style.zIndex = '500'; // Entre TileLayer (200) y Markers (600)
        pane.style.pointerEvents = 'none';
      }
    }
  }, [map]);

  const overlayClass = isTacticalMode
    ? (isDarkMode 
        ? 'bg-[radial-gradient(circle_at_30%_50%,transparent_0%,rgba(0,0,0,0.5)_35%,rgba(0,0,0,0.9)_75%,rgba(0,0,0,1)_100%)]'
        : 'bg-[radial-gradient(circle_at_30%_50%,transparent_0%,rgba(0,0,0,0.05)_35%,rgba(0,0,0,0.2)_75%,rgba(0,0,0,0.4)_100%)]')
    : (isDarkMode 
        ? 'bg-[radial-gradient(circle_at_center,transparent_10%,rgba(0,0,0,0.5)_65%,rgba(0,0,0,0.85)_100%)]' 
        : 'bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.1)_75%,rgba(0,0,0,0.25)_100%)]');

  return ReactDOM.createPortal(
    <div className={`absolute inset-0 z-[500] pointer-events-none transition-all duration-1000 ${overlayClass}`}>
      {isDarkMode && !isTacticalMode && (
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/40 via-transparent to-slate-950/70 pointer-events-none"></div>
      )}
    </div>,
    map.getPane('vignette') || document.createElement('div')
  );
};

const MapEventsHandler: React.FC<{
  onMapClick: () => void;
  isClusterLockedRef: React.MutableRefObject<boolean>;
  clusterGroupRef: React.RefObject<any>;
  setLockedClusterId: (id: number | null) => void;
  onInteractionChange?: (interacting: boolean) => void;
}> = ({ onMapClick, isClusterLockedRef, clusterGroupRef, setLockedClusterId, onInteractionChange }) => {
  const map = useMap();
  useEffect(() => {
    const handler = (e: L.LeafletMouseEvent) => {
      // Si el click es en el mapa vacío, desbloqueamos y permitimos cerrar el spider
      if (isClusterLockedRef.current) {
        if (clusterGroupRef.current) {
          clusterGroupRef.current._spiderfyLocked = false;
        }
        setLockedClusterId(null);
        isClusterLockedRef.current = false;
      }
      onMapClick();
    };
    map.on('click', handler);

    // Detección de interacción para HUD Táctico
    const setInteracting = () => onInteractionChange?.(true);
    const setNotInteracting = () => onInteractionChange?.(false);

    map.on('movestart', setInteracting);
    map.on('moveend', setNotInteracting);
    map.on('zoomstart', setInteracting);
    map.on('zoomend', setNotInteracting);

    return () => {
      map.off('click', handler);
      map.off('movestart', setInteracting);
      map.off('moveend', setNotInteracting);
      map.off('zoomstart', setInteracting);
      map.off('zoomend', setNotInteracting);
    };
  }, [map, onMapClick, isClusterLockedRef, clusterGroupRef, setLockedClusterId, onInteractionChange]);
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
  isTacticalMode?: boolean;
  onInteractionChange?: (interacting: boolean) => void;
}

const EmergencyTimer: React.FC<{ activatedAt: string }> = ({ activatedAt }) => {
  const [elapsed, setElapsed] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const activated = new Date(activatedAt);
      const diff = Math.max(0, now.getTime() - activated.getTime());
      
      const hours = Math.floor(diff / 3600000);
      const minutes = Math.floor((diff % 3600000) / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      
      let timeStr = '';
      if (hours > 0) timeStr += `${hours}H `;
      timeStr += `${minutes}m ${seconds}s`;
      
      setElapsed(timeStr);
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
  height = '100%',
  focusEmergencyId = null,
  focusTrigger = 0,
  isTacticalMode = false,
  onInteractionChange
}) => {
  const { isDarkMode } = useTheme();
  const [mapCenter] = useState<[number, number]>([-25.2637, -57.5759]); // Asunción, Paraguay
  const [mapZoom] = useState(12);
  const [lockedClusterId, setLockedClusterId] = useState<number | null>(null);

  const mapRef = useRef<L.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const spiderfyTimerRef = useRef<NodeJS.Timeout | null>(null);
  // Ref sincronizado con lockedClusterId para acceso en event handlers sin closures obsoletos
  const isClusterLockedRef = useRef<boolean>(false);
  // Ref para el ID del cluster bloqueado (para comparaciones en callbacks)
  const lockedClusterIdRef = useRef<number | null>(null);
  // Ref al cluster group de Leaflet para poder llamar unspiderfy directamente
  const clusterGroupRef = useRef<any>(null);
  // Ref al cluster layer actualmente spiderfied
  const activeSpiderfiedClusterRef = useRef<any>(null);

  // Memoizar opciones de cluster para cumplir las reglas de hooks (no llamarlas condicionalmente)
  const spiderLegPolylineOptions = useMemo(() => ({
    weight: 1.5,
    color: isDarkMode ? '#475569' : '#cbd5e1',
    opacity: 0.5
  }), [isDarkMode]);

  const clusterIconCreateFunction = useMemo(() => (cluster: any) => {
    const count = cluster.getChildCount();
    const markers = cluster.getAllChildMarkers();
    const statuses = markers.map((m: any) => m.options.icon?.options?.status);
    const hasReinforcements = markers.some((m: any) => m.options.icon?.options?.needsReinforcements);
    const hasActive = statuses.includes('active');
    const hasAttending = statuses.includes('attending');
    const hasPending = statuses.includes('pending_confirmation');
    const hasResolved = statuses.includes('resolved');

    let colorClass = 'bg-slate-400 text-white';
    let borderClass = 'border-slate-300';
    let shadowClass = 'shadow-lg';
    let pulseColor = '';
    let hexPulseColor = '';

    if (hasActive) {
      colorClass = 'bg-red-500 text-white';
      borderClass = 'border-red-200';
      shadowClass = hasReinforcements ? 'shadow-[0_0_20px_rgba(239,68,68,0.8)]' : 'shadow-[0_0_15px_rgba(239,68,68,0.6)]';
      pulseColor = 'border-red-500';
      hexPulseColor = '#EF4444';
    } else if (hasAttending) {
      colorClass = 'bg-orange-500 text-white';
      borderClass = 'border-orange-200';
      shadowClass = hasReinforcements ? 'shadow-[0_0_20px_rgba(249,115,22,0.6)]' : 'shadow-[0_0_15px_rgba(249,115,22,0.4)]';
      pulseColor = 'border-orange-500';
      hexPulseColor = '#F97316';
    } else if (hasPending) {
      colorClass = 'bg-cyan-500 text-white';
      borderClass = 'border-cyan-200';
      shadowClass = 'shadow-[0_0_15px_rgba(6,182,212,0.4)]';
      pulseColor = 'border-cyan-500';
      hexPulseColor = '#06b6d4';
    } else if (hasResolved) {
      colorClass = 'bg-emerald-500 text-white';
      borderClass = 'border-emerald-200';
      shadowClass = 'shadow-[0_0_15px_rgba(16,185,129,0.4)]';
      pulseColor = 'border-emerald-500';
      hexPulseColor = '#10B981';
    } else {
      colorClass = 'bg-slate-500 text-white';
      borderClass = 'border-slate-300';
      shadowClass = 'shadow-md';
    }

    return L.divIcon({
      html: `
        <div class="relative w-12 h-12 flex items-center justify-center">
          ${hasReinforcements ? `
            <div class="absolute -inset-1 rounded-full border-4 ${pulseColor} animate-pulse opacity-50 z-0"></div>
          ` : ''}
          <div class="w-10 h-10 rounded-full ${colorClass} ${borderClass} border-[3px] ${shadowClass} flex items-center justify-center font-black text-sm z-10 transition-transform duration-300 transform hover:scale-110">
            ${count}
          </div>
          ${(hasActive || hasAttending || hasPending || hasReinforcements) ? `<div class="absolute inset-1 rounded-full border-2 animate-ping opacity-60" style="border-color: ${hexPulseColor}"></div>` : ''}
        </div>
      `,
      className: 'custom-cluster-icon',
      iconSize: [48, 48],
      iconAnchor: [24, 24]
    });
  }, []);

  // Efecto para sincronizar los refs y el estado del patch de la librería
  useEffect(() => {
    isClusterLockedRef.current = lockedClusterId !== null;
    lockedClusterIdRef.current = lockedClusterId;

    // Aplicar patch en tiempo de ejecución a la clase MarkerClusterGroup si no está aplicado
    const LAny = L as any;
    if (LAny.MarkerClusterGroup && !LAny.MarkerClusterGroup.prototype._patched) {
      const MG = LAny.MarkerClusterGroup.prototype;
      const originalUnspiderfy = MG._unspiderfy;
      MG._unspiderfy = function (zoomDetails: any) {
        if (this._spiderfyLocked && !zoomDetails) return;
        return originalUnspiderfy.apply(this, arguments);
      };

      const originalWrapper = MG._unspiderfyWrapper;
      MG._unspiderfyWrapper = function () {
        if (this._spiderfyLocked) return;
        return originalWrapper.apply(this, arguments);
      };
      MG._patched = true;
    }

    // Sincronizar con el flag del patch en la instancia directamente
    if (clusterGroupRef.current) {
      clusterGroupRef.current._spiderfyLocked = lockedClusterId !== null;
    }
  }, [lockedClusterId]);

  const handleMarkerMouseOver = (emergency: Emergency, e?: L.LeafletMouseEvent) => {
    // Si entramos a un marcador individual, cancelamos cualquier cierre programado del cluster
    if (spiderfyTimerRef.current) {
      clearTimeout(spiderfyTimerRef.current);
      spiderfyTimerRef.current = null;
    }

    // CAPA DE SEGURIDAD: Evitar popup si estamos sobre un icono de cluster
    // Event Bus para controlar el popup sin provocar re-renders en el mapa
    popupBus.show(emergency);
  };

  const handleMarkerMouseOut = () => {
    popupBus.hide();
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
  const validEmergencies = useMemo(() => {
    const filtered = emergencies.filter(emergency =>
      emergency.location &&
      typeof emergency.location.latitude === 'number' &&
      typeof emergency.location.longitude === 'number' &&
      !isNaN(emergency.location.latitude) &&
      !isNaN(emergency.location.longitude)
    );
    
    // Log de diagnóstico si hay discrepancia (útil para depuración en desarrollo)
    if (filtered.length !== emergencies.length) {
      const missing = emergencies.filter(e => !filtered.includes(e));
      console.warn(`[Map] Filtradas ${emergencies.length - filtered.length} emergencias por ubicación inválida:`, 
        missing.map(m => ({ id: m.id, status: m.status, loc: m.location }))
      );
    }
    
    return filtered;
  }, [emergencies]);

  const handleMarkerClick = (emergency: Emergency, e?: L.LeafletMouseEvent) => {
    // Detener la propagación al mapa para evitar que Leaflet cierre el spider
    if (e && e.originalEvent) {
      L.DomEvent.stop(e.originalEvent);
    } else if (e) {
      L.DomEvent.stop(e);
    }

    // Bloquear el spiderfied view usando el patch
    if (clusterGroupRef.current) {
      clusterGroupRef.current._spiderfyLocked = true;

      // Sincronizar con el estado de React para que MapEventsHandler pueda desbloquearlo
      const marker = e?.target;
      if (marker && marker.__parent) {
        const clusterId = L.stamp(marker.__parent);
        setLockedClusterId(clusterId);
      }
    }

    if (onEmergencySelect) {
      onEmergencySelect(emergency);
    }
  };

  const handleMapClick = () => {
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

  // Event Bus para controlar el popup sin provocar re-renders en el mapa
  const popupBus = {
    show: (emergency: Emergency) => {
      window.dispatchEvent(new CustomEvent('app:show-hover-popup', { detail: emergency }));
    },
    hide: () => {
      window.dispatchEvent(new CustomEvent('app:hide-hover-popup'));
    }
  };

  // Componente para sincronizar la instancia del mapa con el ref del padre
  const SyncMap: React.FC<{ mapRef: React.MutableRefObject<L.Map | null> }> = ({ mapRef }) => {
    const map = useMap();
    useEffect(() => {
      mapRef.current = map;
      return () => { mapRef.current = null; };
    }, [map, mapRef]);
    return null;
  };

  interface PopupPosition {
    x: number;
    y: number;
    direction: 'up' | 'down' | 'left' | 'right';
    translateX: string;
    translateY: string;
    arrowLeft: string;
    arrowTop: string;
  }

  const HoverPopupManager = ({ 
    isDarkMode, 
    onManageEmergency, 
    mapRef, 
    isTacticalMode,
    emergencies
  }: { 
    isDarkMode: boolean, 
    onManageEmergency?: (e: Emergency) => void, 
    mapRef: React.MutableRefObject<L.Map | null>,
    isTacticalMode: boolean,
    emergencies: Emergency[]
  }) => {
    const [emergency, setEmergency] = useState<Emergency | null>(null);
    const [position, setPosition] = useState<PopupPosition | null>(null);
    const [isCopied, setIsCopied] = useState(false);
    const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const handleCopy = (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!emergency) return;

      const address = typeof emergency.location.address === 'object'
        ? (emergency.location.address.fullAddress || emergency.location.address.referencePoint || 'N/A')
        : (emergency.location.address || 'N/A');

      const text = `🚨 EMERGENCIA: ${emergency.id.split('-')[0].toUpperCase()}
Estado: ${emergency.status.toUpperCase()}
Activación: ${emergency.triggerType.toUpperCase()}
Fecha: ${format(new Date(emergency.activatedAt), 'dd/MM/yyyy HH:mm:ss', { locale: es })}
Ubicación: ${address}
Link: https://www.google.com/maps?q=${emergency.location.latitude},${emergency.location.longitude}`;

      navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    };

    useEffect(() => {
      const handleShow = (e: any) => {
        if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
        setEmergency(e.detail);
      };
      const handleHide = () => {
        hideTimeoutRef.current = setTimeout(() => {
          setEmergency(null);
        }, 150);
      };

      window.addEventListener('app:show-hover-popup', handleShow);
      window.addEventListener('app:hide-hover-popup', handleHide);
      return () => {
        window.removeEventListener('app:show-hover-popup', handleShow);
        window.removeEventListener('app:hide-hover-popup', handleHide);
      };
    }, []);

    // Sincronizar con datos en vivo si la emergencia se actualiza en el store
    useEffect(() => {
      if (emergency) {
        const liveEmergency = emergencies.find(e => e.id === emergency.id);
        if (liveEmergency && liveEmergency.lastLocationUpdate !== emergency.lastLocationUpdate) {
          setEmergency(liveEmergency);
        }
      }
    }, [emergencies, emergency]);

    useEffect(() => {
      const map = mapRef.current;
      if (!emergency || !map) return;

      const updatePosition = () => {
        try {
          if (!emergency.location?.latitude || !emergency.location?.longitude) return;
          const container = map.getContainer();
          const point = map.latLngToContainerPoint([emergency.location.latitude, emergency.location.longitude]);
          const rect = container.getBoundingClientRect();

          const popupHeight = 400; // Un poco más alto para seguridad
          const popupWidth = 320;
          const padding = 20;
          const safeRightMargin = rect.width < 1200 ? 50 : 250; 
          const safeLeftMargin = 80;

          const viewportY = rect.top + point.y;
          const viewportX = rect.left + point.x;

          let direction: 'up' | 'down' | 'left' | 'right' = 'up';
          let translateX = '-50%';
          let translateY = 'calc(-100% - 25px)';
          let arrowLeft = '50%';
          let arrowTop = '100%';

          // 1. Prioridad Vertical: Intentar Arriba
          const fitsUp = viewportY > popupHeight + padding;
          const fitsDown = (viewportY + popupHeight + padding) < window.innerHeight;

          if (!fitsUp && fitsDown) {
            direction = 'down';
            translateY = '25px';
            arrowTop = '-8px';
          } else if (!fitsUp && !fitsDown) {
            // No cabe ni arriba ni abajo -> Intentar Lados
            const fitsRight = (viewportX + popupWidth + padding) < (window.innerWidth - safeRightMargin);
            const fitsLeft = (viewportX - popupWidth - padding) > safeLeftMargin;

            if (fitsRight) {
              direction = 'right';
              translateX = '25px';
              translateY = '-50%';
              arrowLeft = '-8px';
              arrowTop = '50%';
            } else if (fitsLeft) {
              direction = 'left';
              translateX = 'calc(-100% - 25px)';
              translateY = '-50%';
              arrowLeft = '100%';
              arrowTop = '50%';
            } else {
              // Si no cabe en ningún lado (pantalla muy pequeña), forzar abajo con scroll interno si fuera necesario
              direction = 'down';
              translateY = '25px';
              arrowTop = '-8px';
            }
          }

          // Ajuste horizontal solo para up/down
          if (direction === 'up' || direction === 'down') {
            if (point.x < (popupWidth / 2) + safeLeftMargin) {
              const shiftPercent = Math.max(5, ((point.x - safeLeftMargin) / popupWidth) * 100);
              translateX = `-${Math.min(40, shiftPercent)}%`;
              arrowLeft = `${Math.min(40, shiftPercent)}%`;
            } else if (point.x > rect.width - (popupWidth / 2) - safeRightMargin) {
              const overlap = point.x - (rect.width - safeRightMargin - (popupWidth / 2));
              const shiftPercent = 50 + ((overlap / popupWidth) * 100);
              translateX = `-${Math.min(95, shiftPercent)}%`;
              arrowLeft = `${Math.min(95, shiftPercent)}%`;
            }
          }

          const newPosition: PopupPosition = {
            x: viewportX,
            y: viewportY,
            direction,
            translateX,
            translateY,
            arrowLeft,
            arrowTop
          };

          setPosition(newPosition);
        } catch (e) {
          console.debug('Error updating popup position:', e);
        }
      };

      updatePosition();
      map.on('move zoom', updatePosition);
      return () => {
        map.off('move zoom', updatePosition);
      };
    }, [emergency, mapRef]);

    if (!emergency || !position || isTacticalMode) return null;

    return ReactDOM.createPortal(
      <div
        className="fixed z-[999999] pointer-events-auto transition-all duration-300 animate-fade-in"
        style={{
          left: position.x,
          top: position.y,
          transform: `translate(${position.translateX}, ${position.translateY})`
        }}
        onMouseEnter={() => {
          if (hideTimeoutRef.current) clearTimeout(hideTimeoutRef.current);
        }}
        onMouseLeave={() => {
          setEmergency(null);
        }}
      >
        <div className="relative group">
          <div className={`rounded-3xl ${isDarkMode 
            ? 'bg-slate-900/60 border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]' 
            : 'bg-white/70 border-white shadow-[0_20px_50px_rgba(0,0,0,0.1)]'
          } backdrop-blur-3xl border shadow-2xl relative overflow-hidden ring-1 ${isDarkMode ? 'ring-white/5' : 'ring-black/5'}`}>
            
            {/* Brillo Superior */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"></div>

            {/* Contenido principal Desktop */}
            <div className="p-4 min-w-[340px] relative z-10">
              {/* Encabezado con ID y Botón de Copiar */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-lg ${
                    emergency.status === 'active' ? 'bg-red-500 shadow-red-500/40 animate-pulse' : 
                    emergency.status === 'pending_confirmation' ? 'bg-cyan-500 shadow-cyan-500/40' : 
                    'bg-blue-500 shadow-blue-500/40'
                  } text-white`}>
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${
                        emergency.status === 'active' ? 'bg-red-500' : 
                        emergency.status === 'pending_confirmation' ? 'bg-cyan-500' : 'bg-emerald-500'
                      }`}></div>
                      <h4 className={`font-black text-sm uppercase tracking-wider font-mono ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                        {emergency.id.split('-')[0]}
                      </h4>
                    </div>
                      <div className="flex flex-col font-mono uppercase mt-0.5">
                        <span className={`text-[10px] font-bold ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>
                          {format(new Date(emergency.activatedAt), 'dd/MM/yyyy', { locale: es })}
                        </span>
                        <span className={`text-lg font-black text-white`}>
                          {format(new Date(emergency.activatedAt), 'HH:mm:ss', { locale: es })}
                        </span>
                      </div>
                  </div>
                </div>

                <button
                  onClick={handleCopy}
                  className={`p-3 rounded-xl transition-all duration-200 flex items-center justify-center group/copy ${
                    isCopied 
                    ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/30' 
                    : `${isDarkMode ? 'bg-white/5 border-white/10 hover:bg-white/10' : 'bg-slate-100 border-slate-200 hover:bg-slate-200 text-slate-600'} border`
                  }`}
                  title="Copiar información"
                >
                  {isCopied ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" /></svg>
                  ) : (
                    <svg className="w-5 h-5 transition-transform group-hover/copy:scale-110" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Información Técnica */}
              <div className="space-y-2">
                {(emergency.status === 'active' || emergency.status === 'attending') && (
                  <div className={`p-3 rounded-2xl border ${
                    isDarkMode ? 'bg-red-500/5 border-red-500/20' : 'bg-red-50 border-red-100'
                  } flex items-center justify-between relative overflow-hidden group/timer`}>
                    <div className="absolute inset-0 bg-gradient-to-r from-red-500/0 via-red-500/5 to-red-500/0 translate-x-[-100%] group-hover/timer:translate-x-[100%] transition-transform duration-1000"></div>
                    <div className="flex flex-col">
                      <span className="text-[9px] font-black uppercase text-red-500/60 tracking-tighter">Tiempo</span>
                      <span className="text-red-500 font-mono font-black text-xl leading-none">
                        <EmergencyTimer activatedAt={emergency.activatedAt} />
                      </span>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
                      <svg className="w-5 h-5 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    </div>
                  </div>
                )}

                <div className={`grid grid-cols-2 gap-2`}>
                  <div className={`p-2 px-3 rounded-xl border ${isDarkMode ? 'bg-white/[0.03] border-white/5' : 'bg-slate-50 border-slate-200/60'}`}>
                    <span className="block text-[8px] font-bold opacity-40 uppercase">Activación</span>
                    <span className={`font-black text-[9px] uppercase truncate ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                      {emergency.triggerType}
                    </span>
                  </div>
                  <div className={`p-2 px-3 rounded-xl border ${isDarkMode ? 'bg-white/[0.03] border-white/5' : 'bg-slate-50 border-slate-200/60'}`}>
                    <span className="block text-[8px] font-bold opacity-40 uppercase">Estado</span>
                    <span className={`font-black text-[9px] uppercase truncate ${
                      emergency.status === 'active' ? 'text-red-500' : 
                      emergency.status === 'attending' ? 'text-orange-500' : 
                      emergency.status === 'pending_confirmation' ? 'text-cyan-500' : 'text-emerald-500'
                    }`}>
                      {emergency.status}
                    </span>
                  </div>
                </div>

                <div className={`p-3 rounded-xl border ${isDarkMode ? 'bg-white/[0.03] border-white/5' : 'bg-slate-50 border-slate-200/60'}`}>
                  <div className="flex items-center gap-2">
                    <span className="p-1 rounded-lg bg-blue-500/10 text-blue-500">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                    </span>
                    <div className="flex-1 overflow-hidden">
                      <p className={`font-bold text-xs truncate ${isDarkMode ? 'text-white/90' : 'text-slate-800'}`}>
                        {typeof emergency.location.address === 'object' 
                          ? (emergency.location.address.referencePoint || emergency.location.address.fullAddress || 'Calculando dirección...') 
                          : (emergency.location.address || 'Ubicación Desconocida')}
                      </p>
                      <div className="flex items-center gap-2 opacity-50 text-[9px] font-mono mt-0.5">
                         <span className="truncate">{typeof emergency.location.address === 'object' ? (emergency.location.address.city || 'Ciudad N/A') : 'Ciudad N/A'}</span>
                         <span className="opacity-30">|</span>
                         <span className="truncate">{typeof emergency.location.address === 'object' ? (emergency.location.address.neighborhood || 'Barrio N/A') : 'Barrio N/A'}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Botón de Acceso Principal Compacto */}
              <button
                onClick={() => {
                  setEmergency(null);
                  if (onManageEmergency) onManageEmergency(emergency);
                }}
                className={`mt-3 w-full group/btn relative overflow-hidden transition-all duration-300 rounded-xl shadow-xl hover:shadow-blue-600/20 active:scale-95`}
              >
                <div className={`absolute inset-0 bg-gradient-to-r from-blue-700 to-blue-500 transition-all duration-300 group-hover/btn:scale-110`}></div>
                <div className="relative py-4 px-6 flex items-center justify-center gap-2">
                  <span className="text-white text-[11px] font-black uppercase tracking-[0.25em]">Acceder a Consola</span>
                  <svg className="w-4 h-4 text-white transition-transform duration-300 group-hover/btn:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
                </div>
              </button>
            </div>
          </div>

          {/* Triángulo indicador SVG (Smart-Arrow) */}
          <svg 
            width="16" height="16" 
            viewBox="0 0 16 16" 
            className="absolute z-[-1] transition-all duration-300"
            style={{ 
              left: position.arrowLeft, 
              top: position.arrowTop,
              transform: 'translate(-50%, -50%)'
            }}
          >
            <path 
              d={
                position.direction === 'up' ? "M0,0 L16,0 L8,16 Z" :    // Puntos Abajo
                position.direction === 'down' ? "M0,16 L16,16 L8,0 Z" : // Puntos Arriba
                position.direction === 'left' ? "M0,0 L0,16 L16,8 Z" :  // Puntos Derecha
                "M16,0 L16,16 L0,8 Z"                                   // Puntos Izquierda (direction === 'right')
              }
              fill={isDarkMode ? '#0f172a' : 'white'}
              stroke={isDarkMode ? 'rgba(255,255,255,0.2)' : '#cbd5e1'}
              strokeWidth="1.5"
            />
          </svg>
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
            className={`p-3 rounded-xl shadow-xl border backdrop-blur-sm transition-all duration-200 hover:scale-105 flex items-center justify-center ${isDarkMode ? 'bg-slate-800/80 border-slate-600 text-white hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            title="Mi Ubicación"
          >
            <span className="text-xl leading-none">📍</span>
          </button>

          <button
            onClick={handleNativeFullscreen}
            className={`p-3 rounded-xl shadow-xl border backdrop-blur-sm transition-all duration-200 hover:scale-105 flex items-center justify-center ${isDarkMode ? 'bg-slate-800/80 border-slate-600 text-white hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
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
              : "https://{s}.basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png"
            }
            maxZoom={20}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          />

          <MapController
            emergencies={emergencies}
            focusEmergencyId={focusEmergencyId}
            focusTrigger={focusTrigger}
            clusterGroupRef={clusterGroupRef}
            setLockedClusterId={setLockedClusterId}
            isTacticalMode={isTacticalMode}
          />
          <VignetteOverlay isDarkMode={isDarkMode} isTacticalMode={isTacticalMode} />
          <MapEventsHandler
            onMapClick={handleMapClick}
            isClusterLockedRef={isClusterLockedRef}
            clusterGroupRef={clusterGroupRef}
            setLockedClusterId={setLockedClusterId}
            onInteractionChange={onInteractionChange}
          />
          <ResizeMap />
          <SyncMap mapRef={mapRef} />

          {isTacticalMode ? (
            // En modo táctico renderizamos los marcadores directamente para evitar errores de MarkerClusterGroup
            // cuando hay transiciones rápidas o solo un elemento.
            validEmergencies.map((emergency) => (
              <Marker
                key={`${emergency.id}-${emergency.status}-${emergency.lastLocationUpdate || emergency.timestamp}`}
                position={[emergency.location.latitude, emergency.location.longitude]}
                icon={createCustomIcon(emergency.status, true, emergency.id, emergency.needsReinforcements)}
                eventHandlers={{
                  mouseover: (e) => handleMarkerMouseOver(emergency, e),
                  mouseout: () => handleMarkerMouseOut(),
                  click: (e) => handleMarkerClick(emergency, e)
                }}
              >
                {isTacticalMode && focusEmergencyId === emergency.id && (
                  <Tooltip 
                    permanent 
                    direction="top" 
                    offset={[0, -20]}
                    className="tactical-tooltip"
                  >
                    <div className="flex flex-col p-1">
                      <span className="text-[10px] font-black uppercase opacity-60">Ubicación Exacta</span>
                      <span className="text-xs font-bold whitespace-nowrap">
                        {typeof emergency.location.address === 'object' 
                          ? (emergency.location.address.referencePoint || emergency.location.address.fullAddress || 'Identificando...') 
                          : (emergency.location.address || 'Ubicación Desconocida')}
                      </span>
                    </div>
                  </Tooltip>
                )}
              </Marker>
            ))
          ) : (
            <MarkerClusterGroup
              ref={clusterGroupRef}
              chunkedLoading
              maxClusterRadius={60}
              spiderfyOnMaxZoom={true}
              showCoverageOnHover={false}
              zoomToBoundsOnClick={true}
              spiderfyDistanceMultiplier={2}
              spiderLegPolylineOptions={spiderLegPolylineOptions}
              onClusterClick={(cluster: any) => {
                const clusterId = L.stamp(cluster.layer);
                
                // Si el cluster ya estaba bloqueado (araña fija), lo desbloqueamos
                if (isClusterLockedRef.current && lockedClusterIdRef.current === clusterId) {
                  if (cluster.originalEvent) L.DomEvent.stopPropagation(cluster.originalEvent);
                  if (clusterGroupRef.current) clusterGroupRef.current._spiderfyLocked = false;
                  setLockedClusterId(null);
                  isClusterLockedRef.current = false;
                  lockedClusterIdRef.current = null;
                  activeSpiderfiedClusterRef.current = null;
                  if (cluster.layer && typeof cluster.layer.unspiderfy === 'function') cluster.layer.unspiderfy();
                  if (cluster.originalEvent) L.DomEvent.stop(cluster.originalEvent);
                } 
                // Nota: El zoom directo ahora la manejamos aquí explícitamente para asegurar robustez
                if (cluster.layer && typeof cluster.layer.zoomToBounds === 'function') {
                  cluster.layer.zoomToBounds({ padding: [40, 40] });
                }
                // No llamamos a stopPropagation aquí arriba para permitir que el zoom funcione.
                
                popupBus.hide();
              }}
              onClusterMouseOver={(cluster: any) => {
                if (spiderfyTimerRef.current) {
                  clearTimeout(spiderfyTimerRef.current);
                  spiderfyTimerRef.current = null;
                }
                popupBus.hide();
                activeSpiderfiedClusterRef.current = cluster.layer;
                if (cluster.layer && typeof cluster.layer.spiderfy === 'function') cluster.layer.spiderfy();
              }}
              onClusterMouseOut={(cluster: any) => {
                if (isClusterLockedRef.current) return;
                if (spiderfyTimerRef.current) clearTimeout(spiderfyTimerRef.current);
                spiderfyTimerRef.current = setTimeout(() => {
                  if (!isClusterLockedRef.current) {
                    if (cluster.layer && typeof cluster.layer.unspiderfy === 'function') cluster.layer.unspiderfy();
                    activeSpiderfiedClusterRef.current = null;
                    popupBus.hide();
                  }
                  spiderfyTimerRef.current = null;
                }, 600);
              }}
              iconCreateFunction={clusterIconCreateFunction}
            >
              {validEmergencies.map((emergency) => (
                <Marker
                  key={`${emergency.id}-${emergency.status}-${emergency.lastLocationUpdate || emergency.timestamp}`}
                  position={[emergency.location.latitude, emergency.location.longitude]}
                  icon={createCustomIcon(
                    emergency.status, 
                    emergency.status === 'active' || emergency.status === 'attending', 
                    emergency.id,
                    emergency.needsReinforcements
                  )}
                  eventHandlers={{
                    mouseover: (e) => handleMarkerMouseOver(emergency, e),
                    mouseout: () => handleMarkerMouseOut(),
                    click: (e) => handleMarkerClick(emergency, e)
                  }}
                />
              ))}
            </MarkerClusterGroup>
          )}

          <HoverPopupManager
            isDarkMode={isDarkMode}
            onManageEmergency={onManageEmergency}
            mapRef={mapRef}
            isTacticalMode={isTacticalMode}
            emergencies={emergencies}
          />
        </MapContainer>
      </div>

    </div>
  );
};

export default EmergencyMap;
