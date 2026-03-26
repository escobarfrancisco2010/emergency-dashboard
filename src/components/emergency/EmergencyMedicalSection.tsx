import React from 'react';
import { Emergency } from '../../types';
import { useTheme } from '../../contexts/ThemeContext';
import { getThemeClasses } from '../../utils/themeUtils';

interface EmergencyMedicalSectionProps {
  emergency: Emergency;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

const EmergencyMedicalSection: React.FC<EmergencyMedicalSectionProps> = ({
  emergency,
  isExpanded,
  onToggleExpand
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  if (!emergency.medicalProfile || Object.keys(emergency.medicalProfile).length === 0) return null;

  return (
    <div className="flex flex-col gap-6">
      <div 
        className="flex items-center justify-between border-b pb-3 border-slate-200/50 cursor-pointer group/header"
        onClick={onToggleExpand}
      >
        <h3 className={`text-sm font-black uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
          <span className={`mr-2 transition-transform duration-300 ${isExpanded ? 'rotate-0' : '-rotate-90'}`}>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
          </span>
          <svg className="w-4 h-4 mr-3 opacity-60 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
          </svg>
          Historial y Perfil Médico
        </h3>
      </div>
      
      {isExpanded && (
        <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-slate-50 border-slate-200/60'} p-10 rounded-3xl border flex flex-col gap-8 shadow-sm`}>
            {/* Fila: Tipo de Sangre y Alergias Críticas */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 pb-8 border-b border-slate-200/60">
              <div className={`p-6 rounded-2xl border ${isDarkMode ? 'bg-red-500/5 border-red-500/20' : 'bg-red-50 border-red-100'}`}>
                <span className={`block text-[11px] font-black uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Tipo de Sangre</span>
                <span className={`text-3xl font-black ${classes.textPrimary}`}>{emergency.medicalProfile.bloodType || 'N/A'}</span>
              </div>
              <div className={`p-6 rounded-2xl border ${isDarkMode ? 'bg-orange-500/5 border-orange-500/20' : 'bg-orange-50 border-orange-100'}`}>
                <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Alergias Críticas</span>
                <div className={`text-lg font-bold ${isDarkMode ? 'text-orange-400' : 'text-orange-700'}`}>
                  {emergency.medicalProfile.allergies || 'Ninguna registrada'}
                </div>
              </div>
            </div>

            {/* Fila: Condiciones y Medicamentos */}
            <div className="space-y-8 pb-8 border-b border-slate-200/60">
              <div>
                <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Condiciones Médicas Preexistentes</span>
                <p className={`text-lg font-bold leading-relaxed ${classes.textPrimary}`}>
                  {emergency.medicalProfile.medicalConditions || 'Sin condiciones reportadas'}
                </p>
              </div>
              <div>
                <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Medicamentos Actuales</span>
                <p className={`text-lg font-medium ${classes.textSecondary}`}>
                  {emergency.medicalProfile.medications || 'No consume medicamentos'}
                </p>
              </div>
            </div>

            {/* Fila: Seguro y Doctor Operativo */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div>
                <span className={`block text-[11px] font-bold uppercase mb-2 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Seguro Médico</span>
                <span className={`text-lg font-bold ${classes.textPrimary}`}>{emergency.medicalProfile.insuranceInfo || 'N/A'}</span>
              </div>
              <div className="lg:border-l lg:border-slate-200/60 lg:pl-10">
                <span className={`block text-[11px] font-bold uppercase mb-1 ${isDarkMode ? 'text-white/50' : classes.textSecondary}`}>Médico de Referencia</span>
                <div className={`text-lg font-bold ${classes.textPrimary}`}>{emergency.medicalProfile.doctorName || 'N/A'}</div>
                <div className="text-base font-mono opacity-50">{emergency.medicalProfile.doctorContact}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmergencyMedicalSection;
