import React, { useState } from 'react';
import LiveEmergencyDisplay from './LiveEmergencyDisplay';
import EmergencyHistory from './EmergencyHistory';
import EmergencyMap from './EmergencyMap';
import AnalyticsDashboard from './AnalyticsDashboard';
import { webSocketService, Emergency } from '../services/WebSocketService';

type ViewMode = 'live' | 'history' | 'map' | 'analytics';

const EmergencyDashboard: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>('live');
  const [historyFilter, setHistoryFilter] = useState<string>('all');
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);

  const handleViewHistory = (status?: string) => {
    setHistoryFilter(status || 'all');
    setViewMode('history');
  };

  const handleBackToLive = () => {
    setViewMode('live');
    setHistoryFilter('all');
  };

  const handleViewMap = () => {
    setViewMode('map');
  };

  const handleViewAnalytics = () => {
    setViewMode('analytics');
  };

  const handleEmergencySelect = (emergency: Emergency) => {
    setSelectedEmergency(emergency);
    // Aquí podrías abrir un modal o navegar a detalles
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'active': return 'Activas';
      case 'resolved': return 'Resueltas';
      case 'cancelled': return 'Canceladas';
      case 'attending': return 'En Atención';
      default: return 'Todas';
    }
  };

  return (
    <div className="space-y-4 w-full">
      {/* Navegación */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setViewMode('live')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 ${
              viewMode === 'live'
                ? 'bg-blue-500 text-white shadow-lg'
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            🚨 Emergencias
          </button>
          <button
            onClick={handleViewMap}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 ${
              viewMode === 'map'
                ? 'bg-green-500 text-white shadow-lg'
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            🗺️ Mapa
          </button>
          <button
            onClick={handleViewAnalytics}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 ${
              viewMode === 'analytics'
                ? 'bg-orange-500 text-white shadow-lg'
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            📊 Analíticas
          </button>
          <button
            onClick={() => setViewMode('history')}
            className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 ${
              viewMode === 'history'
                ? 'bg-purple-500 text-white shadow-lg'
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            📋 Historial
          </button>
        </div>

        {/* Indicador de filtro activo */}
        {viewMode === 'history' && historyFilter !== 'all' && (
          <div className="flex items-center space-x-3">
            <span className="text-slate-400 text-sm">Filtro activo:</span>
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-purple-500/20 text-purple-400 border border-purple-500/30">
              {getStatusLabel(historyFilter)}
            </span>
            <button
              onClick={() => setHistoryFilter('all')}
              className="text-slate-400 hover:text-white text-sm"
            >
              ✕ Limpiar
            </button>
          </div>
        )}
      </div>

      {/* Contenido */}
      {viewMode === 'live' ? (
        <LiveEmergencyDisplay 
          onViewHistory={handleViewHistory}
          onEmergenciesUpdate={setEmergencies}
        />
      ) : viewMode === 'map' ? (
        <div className="space-y-4">
          {/* Botón de regreso desde el mapa */}
          <div className="flex justify-start">
            <button
              onClick={handleBackToLive}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-slate-500/20 hover:bg-slate-500/30 text-slate-400 hover:text-white transition-all duration-200"
            >
              <span>←</span>
              <span>Volver a Emergencias Activas</span>
            </button>
          </div>
          
          <EmergencyMap 
            emergencies={emergencies}
            onEmergencySelect={handleEmergencySelect}
            height="600px"
          />
        </div>
      ) : viewMode === 'analytics' ? (
        <AnalyticsDashboard 
          emergencies={emergencies}
          onBack={handleBackToLive}
        />
      ) : (
        <div className="space-y-4">
          {/* Botón de regreso */}
          {historyFilter !== 'all' && (
            <div className="flex justify-start">
              <button
                onClick={handleBackToLive}
                className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-slate-500/20 hover:bg-slate-500/30 text-slate-400 hover:text-white transition-all duration-200"
              >
                <span>←</span>
                <span>Volver a Emergencias Activas</span>
              </button>
            </div>
          )}
          
          <EmergencyHistory initialStatus={historyFilter} />
        </div>
      )}
    </div>
  );
};

export default EmergencyDashboard;
