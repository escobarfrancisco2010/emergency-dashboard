import React from 'react';
import { Emergency } from '../../types';
import { useTheme } from '../../contexts/ThemeContext';
import { getThemeClasses } from '../../utils/themeUtils';

interface EmergencyHeaderProps {
  emergency: Emergency;
  currentDuration: string;
  isCollapsed: boolean;
  onClose: () => void;
  onToggleCollapse: (collapsed: boolean) => void;
  onRefocus?: () => void;
}

const EmergencyHeader: React.FC<EmergencyHeaderProps> = ({
  emergency,
  currentDuration,
  isCollapsed,
  onClose,
  onToggleCollapse,
  onRefocus
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  if (isCollapsed) {
    return (
      <div className="absolute top-0 right-0 w-12 h-full flex items-center justify-center pointer-events-auto">
        <button
          onClick={() => onToggleCollapse(false)}
          className="p-3 text-blue-500 hover:text-blue-400 transition-all animate-pulse absolute top-1/2 -translate-y-1/2 left-0 right-0 flex justify-center"
          title="Expandir detalles"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className={`sticky top-0 z-[1070] flex flex-col gap-4 p-4 md:p-5 border-b transition-all duration-300 ${isDarkMode ? 'bg-transparent border-white/10' : 'bg-white/50 border-slate-200'}`}>
      {/* Fila 1: Todo el Panel Táctico y Controles */}
      <div className="flex items-center justify-between w-full gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {/* Status Badge - Compacta */}
          <span className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[8px] font-black uppercase tracking-[0.15em] whitespace-nowrap flex-shrink-0
            ${emergency.status === 'active' ? (isDarkMode ? 'bg-red-500/10 border-red-500/20 text-red-500' : 'bg-red-50 border-red-200 text-red-600') :
              emergency.status === 'attending' ? (isDarkMode ? 'bg-orange-500/10 border-orange-500/20 text-orange-500' : 'bg-orange-50 border-orange-200 text-orange-600') :
              emergency.status === 'pending_confirmation' ? (isDarkMode ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400' : 'bg-cyan-50 border-cyan-200 text-cyan-600') :
              emergency.status === 'resolved' ? (isDarkMode ? 'bg-green-500/10 border-green-500/20 text-green-500' : 'bg-green-50 border-green-200 text-green-600') :
              (isDarkMode ? 'bg-slate-500/10 border-slate-500/20 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500')
            }`}>
            <span className={`w-1 h-1 rounded-full mr-1.5 ${emergency.status === 'active' || emergency.status === 'pending_confirmation' ? 'animate-pulse' : ''} 
              ${emergency.status === 'active' ? 'bg-red-500' :
                emergency.status === 'attending' ? 'bg-orange-500' :
                emergency.status === 'pending_confirmation' ? 'bg-cyan-500' :
                emergency.status === 'resolved' ? 'bg-green-500' : 'bg-slate-500'
              }`} />
            {({
              'active': 'ACTIVA',
              'attending': 'EN CURSO',
              'pending_confirmation': 'PENDIENTE',
              'resolved': 'RESUELTA',
              'cancelled': 'ANULADA'
            } as Record<string, string>)[emergency.status] || 'PENDIENTE'}
          </span>

          {/* Enfocar - Compacto */}
          <button
            onClick={onRefocus}
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded border transition-all active:scale-95 flex-shrink-0 group/focus ${
              isDarkMode ? 'bg-white/5 border-white/10 text-white/40 hover:text-white hover:bg-white/10' : 'bg-white border-slate-200 text-slate-500 hover:text-blue-600 shadow-sm'
            }`}
          >
            <svg className="w-2.5 h-2.5 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            </svg>
            <span className="text-[8px] font-black uppercase tracking-widest">Enfocar</span>
          </button>

          {/* Timer - Compacto */}
          <div className={`text-[8px] font-black tracking-widest px-1.5 py-0.5 rounded border flex-shrink-0 whitespace-nowrap ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-white text-slate-600 border-slate-200 shadow-sm'}`}>
            T+ {currentDuration}
          </div>
        </div>

        {/* Acciones de Modal - Más pequeñas */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => onToggleCollapse(true)}
            className={`rounded-lg w-9 h-9 border flex items-center justify-center transition-all duration-300 ${isDarkMode 
                ? 'bg-white/5 border-white/10 text-white hover:bg-blue-500/20 hover:border-blue-500/50' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-blue-600'
              } active:scale-90`}
            title="Contraer panel"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 5l7 7-7 7M5 5l7 7-7 7" /></svg>
          </button>

          <button
            onClick={onClose}
            className={`rounded-lg w-9 h-9 border flex items-center justify-center transition-all duration-300 ${isDarkMode 
                ? 'bg-white/5 border-white/10 text-white hover:bg-red-500/20 hover:border-red-500/50' 
                : 'bg-white border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600'
              } active:scale-90`}
            title="Cerrar modal"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
      </div>

      {/* Fila 2: ID de Emergencia Full Width */}
      <div className="w-full">
        <h1 className={`text-xl md:text-2xl font-black tracking-widest flex items-center gap-3 ${classes.textPrimary}`}>
          <div className="flex items-center gap-2 group/id w-full">
            <span className="opacity-10 font-black flex-shrink-0">#</span>
            <span className="break-all leading-tight">{emergency.id.split('_').slice(1).join('_')}</span>
            <button
              onClick={() => {
                const id = `#${emergency.id.split('_').slice(1).join('_')}`;
                navigator.clipboard.writeText(id);
              }}
              className="p-1.5 rounded-md hover:bg-white/10 transition-all opacity-0 group-hover/id:opacity-100 flex-shrink-0"
              title="Copiar ID"
            >
              <svg className="w-4 h-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
            </button>
          </div>
        </h1>
      </div>
    </div>
  );
};

export default EmergencyHeader;
