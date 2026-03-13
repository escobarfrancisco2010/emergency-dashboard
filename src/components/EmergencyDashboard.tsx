import React, { useState } from 'react';
import LiveEmergencyDisplay from './LiveEmergencyDisplay';
import EmergencyHistory from './EmergencyHistory';
import AnalyticsDashboard from './AnalyticsDashboard';
import { Emergency } from '../types';

interface EmergencyDashboardProps {
  viewMode: string;
  setViewMode: (view: string) => void;
}

const EmergencyDashboard: React.FC<EmergencyDashboardProps> = ({ viewMode, setViewMode }) => {
  const [historyFilter, setHistoryFilter] = useState<string>('all');
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);

  const handleViewHistory = (status?: string) => {
    setHistoryFilter(status || 'all');
    setViewMode('history');
  };

  const handleBackToLive = () => {
    setViewMode('live');
    setHistoryFilter('all');
  };


  return (
    <div className={`w-full flex-1 flex flex-col ${viewMode === 'live' ? 'h-full' : ''}`}>
      {/* Contenido Dinámico */}
      {viewMode === 'live' ? (
        <LiveEmergencyDisplay
          onViewHistory={handleViewHistory}
          onEmergenciesUpdate={setEmergencies}
        />
      ) : viewMode === 'analytics' ? (
        <AnalyticsDashboard
          emergencies={emergencies}
          onBack={handleBackToLive}
        />
      ) : (
        <div className="space-y-4">
          {historyFilter !== 'all' && (
            <div className="flex justify-start mb-2">
              <button
                onClick={handleBackToLive}
                className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-slate-500/10 hover:bg-slate-500/20 text-slate-500 transition-all duration-200"
              >
                <span>← Volver a Emergencias Activas</span>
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
