import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

const RippleEffect = () => (
  <div className="absolute inset-0 z-0 pointer-events-none flex items-center justify-center">
    {[...Array(3)].map((_, i) => (
      <div
        key={i}
        className="absolute rounded-full border border-blue-500/20 animate-ripple"
        style={{
          width: '100%',
          height: '100%',
          animationDelay: `${i * 1.5}s`,
        }}
      />
    ))}
  </div>
);

const TacticalIcon = () => (
  <svg className="w-12 h-12 opacity-40 mb-4 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
  </svg>
);

interface NotFoundProps {
  onReturn?: () => void;
}

const NotFound: React.FC<NotFoundProps> = ({ onReturn }) => {
  const { isDarkMode } = useTheme();

  return (
    <div className={`fixed inset-0 z-[5000] flex items-center justify-center overflow-hidden font-montserrat ${
      isDarkMode ? 'bg-[#01040f]' : 'bg-slate-50'
    }`}>
      {/* Background Ambience */}
      <div className={`absolute inset-0 opacity-40 ${
        isDarkMode 
          ? 'bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-900/10 via-transparent to-transparent' 
          : 'bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-blue-100/40 via-transparent to-transparent'
      }`} />
      
      {/* Central Tactical Sphere Container */}
      <div className="relative w-[380px] h-[380px] sm:w-[520px] sm:h-[520px] flex items-center justify-center">
        
        {/* Outward Ripples */}
        <RippleEffect />

        {/* Dynamic Scan Line (Radar) */}
        <div className={`absolute inset-0 rounded-full border border-white/5 animate-spin-slow ${
          isDarkMode ? 'bg-gradient-to-tr from-blue-500/5 to-transparent' : 'bg-gradient-to-tr from-blue-400/5 to-transparent'
        }`} style={{ animationDuration: '8s' }} />

        {/* The Ghost Sphere */}
        <div className={`relative z-10 w-full h-full rounded-full border backdrop-blur-3xl flex flex-col items-center justify-center text-center p-12 transition-all duration-700 shadow-[0_0_80px_rgba(30,58,138,0.15)] ${
          isDarkMode 
            ? 'bg-white/[0.015] border-white/10 shadow-blue-900/10' 
            : 'bg-white/70 border-slate-200/60 shadow-blue-200/20'
        }`}>
          
          <TacticalIcon />

          {/* Error Number Background */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -z-10 select-none">
            <span className={`text-[12rem] sm:text-[18rem] font-black italic tracking-tighter opacity-[0.03] ${
              isDarkMode ? 'text-white' : 'text-slate-900'
            }`}>
              404
            </span>
          </div>

          <h2 className={`text-xl sm:text-2xl font-black uppercase tracking-[0.4em] mb-3 leading-tight ${
            isDarkMode ? 'text-white/90' : 'text-slate-900'
          }`}>
            Sector No<br/>Encontrado
          </h2>
          
          <p className={`text-[9px] sm:text-[10px] font-bold leading-tight mb-8 px-8 opacity-40 uppercase tracking-[0.25em] ${
            isDarkMode ? 'text-white' : 'text-slate-600'
          }`}>
            Vector de navegación fuera de los parámetros del comando táctico
          </p>

          <button
            onClick={onReturn}
            className={`group relative px-6 py-3 rounded-full font-black uppercase tracking-[0.2em] text-[9px] sm:text-[10px] transition-all duration-300 active:scale-95 overflow-hidden border ${
              isDarkMode 
                ? 'bg-white text-slate-950 border-white hover:bg-transparent hover:text-white' 
                : 'bg-slate-900 text-white border-slate-900 hover:bg-transparent hover:text-slate-900'
            }`}
          >
            <span className="relative z-10 font-black">Restaurar Conexión</span>
            <div className={`absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-300 bg-blue-400`} />
          </button>

          {/* Technical Info Sub-circle */}
          <div className="absolute bottom-8 flex flex-col items-center opacity-30">
            <div className="flex items-center space-x-1.5 mb-1">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              <span className="text-[7px] font-black tracking-widest uppercase">Lost_Signal</span>
            </div>
            <span className="text-[7px] font-black tracking-widest uppercase">0x404_OPERATIONAL_FAULT</span>
          </div>
        </div>
      </div>

      {/* Tailwind Config Extension (Animation) */}
      <style>{`
        @keyframes ripple {
          0% { transform: scale(1); opacity: 0.6; }
          100% { transform: scale(3); opacity: 0; }
        }
        .animate-ripple {
          animation: ripple 4s cubic-bezier(0, 0, 0.2, 1) infinite;
        }
        .animate-spin-slow {
          animation: spin 8s linear infinite;
        }
      `}</style>
    </div>
  );
};

export default NotFound;
