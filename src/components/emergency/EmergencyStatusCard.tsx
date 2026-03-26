import React from 'react';
import { Emergency } from '../../types';
import { parseDate } from '../../utils/dateUtils';
import { useTheme } from '../../contexts/ThemeContext';
import { getThemeClasses } from '../../utils/themeUtils';

interface EmergencyStatusCardProps {
  emergency: Emergency;
  currentDuration: string;
}

const EmergencyStatusCard: React.FC<EmergencyStatusCardProps> = ({
  emergency,
  currentDuration
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const formatTime = (timestamp: string) => {
    if (!timestamp) return '--';
    const date = parseDate(timestamp);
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
      case 'active':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        );
      case 'attending':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        );
      case 'resolved':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
          </svg>
        );
      case 'cancelled':
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
          </svg>
        );
      default:
        return (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  return (
    <div className={`${isDarkMode ? 'bg-blue-900/5 border-blue-500/15' : 'bg-slate-50 border-slate-200/60'} rounded-2xl border overflow-hidden`}>
      <div className="p-4 md:p-8 flex flex-col gap-8">
        <div className="flex items-center space-x-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl border ${
            emergency.status === 'active' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
            emergency.status === 'resolved' ? (isDarkMode ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-green-50 text-green-600 border-green-200') :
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
  );
};

export default EmergencyStatusCard;
