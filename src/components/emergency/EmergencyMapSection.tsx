import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Emergency } from '../../types';
import { useTheme } from '../../contexts/ThemeContext';
import { getThemeClasses } from '../../utils/themeUtils';

// Fix para los iconos de Leaflet en React
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const MapCenterer: React.FC<{ coords: [number, number] }> = ({ coords }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(coords, 16);
  }, [coords, map]);
  return null;
};

interface EmergencyMapSectionProps {
  emergency: Emergency;
  isExpanded: boolean;
  onToggleExpand: (expanded: boolean) => void;
  isSectionVisible: boolean;
  onToggleSection: () => void;
}

const EmergencyMapSection: React.FC<EmergencyMapSectionProps> = ({
  emergency,
  isExpanded,
  onToggleExpand,
  isSectionVisible,
  onToggleSection
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  if (!emergency.location) return null;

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

  return (
    <div className="flex flex-col gap-4">
      <div 
        className="flex items-center justify-between border-b pb-3 border-slate-200/50 cursor-pointer group/header"
        onClick={onToggleSection}
      >
        <h3 className={`text-xs font-black uppercase tracking-widest flex items-center group ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
          <span className={`mr-2 transition-transform duration-300 ${isSectionVisible ? 'rotate-0' : '-rotate-90'}`}>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
          </span>
          <svg className="w-4 h-4 mr-3 opacity-60 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Geolocalización Operativa
          <CopyButton 
            text={`${emergency.location.latitude.toFixed(6)}, ${emergency.location.longitude.toFixed(6)}\n${typeof emergency.location.address === 'object' ? emergency.location.address?.fullAddress || emergency.location.address?.referencePoint : emergency.location.address}`} 
            label="Copiar Ubicación" 
          />
        </h3>
        <div className="flex items-center gap-3">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand(!isExpanded);
            }}
            className={`text-[10px] font-bold uppercase tracking-widest px-4 py-1.5 rounded-full transition-all border ${isExpanded
              ? 'bg-slate-900 text-white border-slate-800'
              : (isDarkMode ? 'bg-slate-900 text-blue-400 border-blue-900/60' : 'bg-slate-50 text-slate-700 border-slate-200')
              } hover:scale-105 active:scale-95 shadow-sm font-bold`}
          >
            {isExpanded ? 'Ocultar Mapa' : 'Visualizar Mapa'}
          </button>
        </div>
      </div>

      {isSectionVisible && (
        <div className="flex flex-col gap-5 animate-in fade-in slide-in-from-top-2 duration-300">
          {/* Mapa Desplegable */}
          {isExpanded && (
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
                    html: `<div class="w-8 h-8 rounded-full border-2 border-white ${emergency.status === 'pending_confirmation' ? 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.8)]' : 'bg-slate-950'} shadow-xl flex items-center justify-center text-xs">
                      <div class="w-2.5 h-2.5 bg-white rounded-full"></div>
                    </div>`,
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
                <span className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Jurisdicción / Ciudad</span>
                <div className={`text-base font-bold ${classes.textPrimary} mt-1 flex items-center gap-2`}>
                  <svg className="w-4 h-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-10V4m-5 10h.01M15 7h1m-1 4h1m-5 10v-3a1 1 0 00-1-1h-2a1 1 0 00-1 1v3M15 21v-3a1 1 0 00-1-1h-2a1 1 0 00-1 1v3" />
                  </svg>
                  <span>
                    {typeof emergency.location.address === 'object' && emergency.location.address !== null
                      ? (emergency.location.address.city || emergency.userProfile?.city || 'Desconocida')
                      : (emergency.userProfile?.city || 'Identificando...')}
                  </span>
                </div>
              </div>
              <div>
                <span className={`text-[10px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/50' : 'text-slate-500'}`}>Barrio / Zona</span>
                <div className={`text-base font-bold ${classes.textPrimary} mt-1 flex items-center gap-2`}>
                  <svg className="w-4 h-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  </svg>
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
  );
};

export default EmergencyMapSection;
