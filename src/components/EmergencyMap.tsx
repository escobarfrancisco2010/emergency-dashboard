import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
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
        <div class="w-${size/4} h-${size/4} rounded-full border-4 border-white shadow-lg flex items-center justify-center text-white font-bold text-xs" 
             style="background-color: ${color}; width: ${size}px; height: ${size}px;">
          ${status === 'active' ? '🚨' : status === 'resolved' ? '✅' : status === 'cancelled' ? '❌' : '👨‍⚕️'}
        </div>
        ${isActive ? `<div class="absolute -top-1 -left-1 w-${size/4 + 2} h-${size/4 + 2} rounded-full border-2 animate-ping" style="border-color: ${color}; width: ${size + 8}px; height: ${size + 8}px;"></div>` : ''}
      </div>
    `,
    className: 'custom-emergency-marker',
    iconSize: [size, size],
    iconAnchor: [size/2, size/2],
    popupAnchor: [0, -size/2]
  });
};

// Componente para centrar el mapa automáticamente
const MapController: React.FC<{ emergencies: Emergency[] }> = ({ emergencies }) => {
  const map = useMap();

  useEffect(() => {
    if (emergencies.length > 0) {
      const validEmergencies = emergencies.filter(e => 
        e.location?.latitude && e.location?.longitude
      );

      if (validEmergencies.length > 0) {
        if (validEmergencies.length === 1) {
          // Si hay solo una emergencia, centrar en ella
          const emergency = validEmergencies[0];
          map.setView([emergency.location.latitude, emergency.location.longitude], 15);
        } else {
          // Si hay múltiples emergencias, ajustar vista para mostrar todas
          const group = L.featureGroup(
            validEmergencies.map(e => 
              L.marker([e.location.latitude, e.location.longitude])
            )
          );
          map.fitBounds(group.getBounds().pad(0.1));
        }
      }
    }
  }, [emergencies, map]);

  return null;
};

interface EmergencyMapProps {
  emergencies: Emergency[];
  onEmergencySelect?: (emergency: Emergency) => void;
  className?: string;
  height?: string;
}

const EmergencyMap: React.FC<EmergencyMapProps> = ({ 
  emergencies, 
  onEmergencySelect, 
  className = '',
  height = '500px'
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);
  
  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([-25.2637, -57.5759]); // Asunción, Paraguay
  const [mapZoom, setMapZoom] = useState(12);

  // Filtrar emergencias con ubicación válida
  const validEmergencies = emergencies.filter(emergency => 
    emergency.location?.latitude && 
    emergency.location?.longitude &&
    !isNaN(emergency.location.latitude) &&
    !isNaN(emergency.location.longitude)
  );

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-red-400 bg-red-500/10 border-red-500/20';
      case 'resolved': return 'text-green-400 bg-green-500/10 border-green-500/20';
      case 'cancelled': return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
      case 'attending': return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
      default: return 'text-slate-300 bg-slate-500/10 border-slate-500/20';
    }
  };

  return (
    <div className={`${className} ${classes.bgPrimary} rounded-2xl border ${classes.borderPrimary} overflow-hidden`}>
      {/* Header del Mapa */}
      <div className={`${classes.bgSecondary} px-6 py-4 border-b ${classes.borderPrimary}`}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className={`text-xl font-semibold ${classes.textPrimary} flex items-center space-x-2`}>
              <span>🗺️</span>
              <span>Mapa de Emergencias en Tiempo Real</span>
            </h3>
            <p className={`text-sm ${classes.textSecondary} mt-1`}>
              {validEmergencies.length} emergencia{validEmergencies.length !== 1 ? 's' : ''} con ubicación
            </p>
          </div>
          
          {/* Leyenda */}
          <div className="flex items-center space-x-4 text-sm">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                <span className="text-xs">🚨</span>
              </div>
              <span className={classes.textSecondary}>Activas</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                <span className="text-xs">👨‍⚕️</span>
              </div>
              <span className={classes.textSecondary}>En Atención</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                <span className="text-xs">✅</span>
              </div>
              <span className={classes.textSecondary}>Resueltas</span>
            </div>
          </div>
        </div>
      </div>

      {/* Contenedor del Mapa */}
      <div style={{ height }} className="relative">
        {validEmergencies.length === 0 ? (
          // Estado vacío
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 bg-slate-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-slate-500/30">
                <span className="text-4xl">🗺️</span>
              </div>
              <h3 className={`text-xl font-semibold ${classes.textPrimary} mb-3`}>
                No hay emergencias con ubicación
              </h3>
              <p className={`${classes.textSecondary} text-lg`}>
                Las emergencias con datos de GPS aparecerán aquí
              </p>
            </div>
          </div>
        ) : (
          // Mapa con emergencias
          <MapContainer
            center={mapCenter}
            zoom={mapZoom}
            style={{ height: '100%', width: '100%' }}
            className="emergency-map"
          >
            <TileLayer
              url={isDarkMode 
                ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              }
              attribution={isDarkMode
                ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
                : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              }
            />
            
            <MapController emergencies={validEmergencies} />
            
            {validEmergencies.map((emergency) => (
              <Marker
                key={emergency.id}
                position={[emergency.location.latitude, emergency.location.longitude]}
                icon={createCustomIcon(emergency.status, emergency.status === 'active' || emergency.status === 'attending')}
                eventHandlers={{
                  click: () => handleMarkerClick(emergency)
                }}
              >
                <Popup className="emergency-popup">
                  <div className="p-2 min-w-[250px]">
                    {/* Header del Popup */}
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-bold text-gray-900">
                        Emergencia #{emergency.id.split('_')[1]}
                      </h4>
                      <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(emergency.status)}`}>
                        {getStatusText(emergency.status)}
                      </span>
                    </div>

                    {/* Información básica */}
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="font-medium text-gray-700">Tipo:</span>
                        <span className="ml-2 text-gray-900">{emergency.triggerType}</span>
                      </div>
                      
                      <div>
                        <span className="font-medium text-gray-700">Activada:</span>
                        <span className="ml-2 text-gray-900">{formatTime(emergency.activatedAt)}</span>
                      </div>

                      {emergency.userProfile?.name && (
                        <div>
                          <span className="font-medium text-gray-700">Usuario:</span>
                          <span className="ml-2 text-gray-900">{emergency.userProfile.name}</span>
                        </div>
                      )}

                      {emergency.userProfile?.phone && (
                        <div>
                          <span className="font-medium text-gray-700">Teléfono:</span>
                          <span className="ml-2 text-gray-900">{emergency.userProfile.phone}</span>
                        </div>
                      )}

                      {/* Coordenadas */}
                      <div>
                        <span className="font-medium text-gray-700">Coordenadas:</span>
                        <div className="ml-2 text-gray-900 font-mono text-xs">
                          {emergency.location.latitude.toFixed(6)}, {emergency.location.longitude.toFixed(6)}
                        </div>
                      </div>

                      {emergency.location.accuracy && (
                        <div>
                          <span className="font-medium text-gray-700">Precisión:</span>
                          <span className="ml-2 text-gray-900">{emergency.location.accuracy}m</span>
                        </div>
                      )}

                      {/* Dirección si está disponible */}
                      {emergency.location.address && (
                        <div>
                          <span className="font-medium text-gray-700">Dirección:</span>
                          <div className="ml-2 text-gray-900 text-xs">
                            {typeof emergency.location.address === 'string' 
                              ? emergency.location.address 
                              : emergency.location.address.fullAddress || 'Dirección no disponible'
                            }
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Botón para ver más detalles */}
                    <button
                      onClick={() => handleMarkerClick(emergency)}
                      className="w-full mt-4 bg-blue-500 hover:bg-blue-600 text-white px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                    >
                      Ver Detalles Completos
                    </button>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        )}
      </div>

      {/* Información adicional en la parte inferior */}
      {validEmergencies.length > 0 && (
        <div className={`${classes.bgSecondary} px-6 py-3 border-t ${classes.borderPrimary}`}>
          <div className="flex items-center justify-between text-sm">
            <div className={`${classes.textSecondary}`}>
              Última actualización: {formatTime(new Date().toISOString())}
            </div>
            <div className="flex items-center space-x-4">
              <span className={`${classes.textSecondary}`}>
                Activas: <span className="text-red-400 font-semibold">
                  {validEmergencies.filter(e => e.status === 'active').length}
                </span>
              </span>
              <span className={`${classes.textSecondary}`}>
                En Atención: <span className="text-blue-400 font-semibold">
                  {validEmergencies.filter(e => e.status === 'attending').length}
                </span>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmergencyMap;
