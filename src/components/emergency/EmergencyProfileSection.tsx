import React from 'react';
import { Emergency } from '../../types';
import { useTheme } from '../../contexts/ThemeContext';
import { getThemeClasses } from '../../utils/themeUtils';

interface EmergencyProfileSectionProps {
  emergency: Emergency;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

const EmergencyProfileSection: React.FC<EmergencyProfileSectionProps> = ({
  emergency,
  isExpanded,
  onToggleExpand
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  if (!emergency.userProfile) return null;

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
    <div className="flex flex-col gap-6">
      <div
        className="flex items-center justify-between border-b pb-3 border-slate-200/50 cursor-pointer group/header"
        onClick={onToggleExpand}
      >
        <h3 className={`text-sm font-black uppercase tracking-widest flex items-center group ${isDarkMode ? 'text-white/70' : classes.textPrimary}`}>
          <span className={`mr-2 transition-transform duration-300 ${isExpanded ? 'rotate-0' : '-rotate-90'}`}>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
          </span>
          <svg className="w-4 h-4 mr-3 opacity-60 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          Registro de Identidad Operativo
          <CopyButton 
            text={`${emergency.userProfile.fullName || emergency.userProfile.name || 'N/A'}\nCI: ${emergency.userProfile.documentNumber || 'N/A'}\nTel: ${emergency.userProfile.phoneNumber || 'N/A'}`} 
            label="Copiar Datos de Identidad" 
          />
        </h3>
      </div>

      {isExpanded && (
        <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-slate-50 border-slate-200/60'} p-10 rounded-3xl shadow-sm border flex flex-col gap-10`}>
            {/* Fila 1: Nombre */}
            <div className="pb-8 border-b border-blue-900/20">
              <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Nombre Completo del Usuario</span>
              <span className={`text-2xl font-bold ${isDarkMode ? 'text-blue-50' : 'text-slate-950'} tracking-tight`}>
                {emergency.userProfile.fullName ||
                  `${emergency.userProfile.firstName || ''} ${emergency.userProfile.lastName || ''}`.trim() ||
                  emergency.userProfile.name ||
                  'Nombre no registrado'}
              </span>
            </div>

            {/* Fila 2: Documento y Teléfono (Formato Filas) */}
            <div className="flex flex-col gap-8 pb-8 border-b border-slate-200/60">
              <div>
                <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Documento (CI)</span>
                <span className={`text-2xl font-mono font-bold ${isDarkMode ? 'text-blue-400' : 'text-slate-950'}`}>
                  {emergency.userProfile.documentNumber || emergency.userProfile.dni || 'N/A'}
                </span>
              </div>
              <div>
                <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Móvil Principal</span>
                <span className={`text-2xl font-mono font-bold ${isDarkMode ? 'text-blue-50' : 'text-slate-950'}`}>
                  {emergency.userProfile.phoneNumber || emergency.userProfile.phone || 'N/A'}
                </span>
              </div>
            </div>

            {/* Fila 3: Email */}
            <div className="pb-8 border-b border-blue-900/20">
              <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Correo Electrónico</span>
              <span className={`text-sm font-bold ${isDarkMode ? 'text-blue-300' : classes.textPrimary} break-all flex items-center gap-2`}>
                <svg className="w-4 h-4 opacity-40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span className="truncate">{emergency.userProfile.email || 'N/A'}</span>
              </span>
            </div>

            {/* Fila 4: Telemetría */}
            <div className="pt-2">
              <span className={`block text-[11px] font-bold uppercase mb-3 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Telemetría Dispositivo</span>
              <div className="flex flex-col gap-2">
                <div className={`w-full text-[10px] font-mono px-3 py-1.5 rounded-md border flex justify-between items-center ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-white text-slate-700 border-slate-300 shadow-sm'}`}>
                  <span className="opacity-60 uppercase">Estado Batería</span>
                  <span className="font-bold flex items-center gap-2 text-slate-950">
                    <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 10.5h.75a.75.75 0 01.75.75v1.5a.75.75 0 01-.75.75H21m-18 3h15a2 2 0 002-2v-6a2 2 0 00-2-2H3a2 2 0 00-2 2v6a2 2 0 002 2z" />
                    </svg>
                    94%
                  </span>
                </div>
                <div className={`w-full text-[10px] font-mono px-3 py-1.5 rounded-md border flex justify-between items-center ${isDarkMode ? 'bg-white/5 text-slate-400 border-white/10' : 'bg-white text-slate-700 border-slate-300 shadow-sm'}`}>
                  <span className="opacity-60 uppercase">Conexión Red</span>
                  <span className="font-bold flex items-center gap-2 text-slate-950">
                    <svg className="w-3.5 h-3.5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.345 6.347c5.858-5.857 15.352-5.857 21.213 0" />
                    </svg>
                    4G/LTE
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Contacto de Auxilio */}
          {(emergency.userProfile.emergencyContactName || emergency.userProfile.emergencyContactPhone) && (
            <div className={`p-8 rounded-3xl border ${isDarkMode ? 'bg-blue-950/10 border-blue-900/40' : 'bg-slate-50 border-slate-200'} flex flex-col md:flex-row md:items-center justify-between gap-8 mt-4 shadow-sm`}>
               <div className="flex items-center space-x-6">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl ${isDarkMode ? 'bg-blue-500/10' : 'bg-slate-100'}`}>
                  <svg className="w-7 h-7 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <div>
                  <div className={`text-[11px] font-bold uppercase tracking-widest ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Contacto de Auxilio Registrado</div>
                  <div className={`text-xl font-bold ${classes.textPrimary}`}>{emergency.userProfile.emergencyContactName}</div>
                </div>
              </div>
              <div className={`px-10 py-4 rounded-2xl text-2xl font-mono font-bold border ${isDarkMode ? 'bg-slate-950 text-white border-blue-900/60 shadow-2xl' : 'bg-white ' + classes.textPrimary + ' border-slate-200'}`}>
                {emergency.userProfile.emergencyContactPhone}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default EmergencyProfileSection;
