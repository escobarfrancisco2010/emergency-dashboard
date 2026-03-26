import React from 'react';
import { Emergency } from '../../types';
import { useTheme } from '../../contexts/ThemeContext';
import { getThemeClasses } from '../../utils/themeUtils';

interface EmergencyContactsSectionProps {
  emergency: Emergency;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

const EmergencyContactsSection: React.FC<EmergencyContactsSectionProps> = ({
  emergency,
  isExpanded,
  onToggleExpand
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);

  const hasContacts = (emergency.contacts && emergency.contacts.length > 0) || 
                     emergency.userProfile?.emergencyContactName || 
                     emergency.userProfile?.emergencyContactPhone;

  if (!hasContacts) return null;

  return (
    <div className="flex flex-col gap-4">
      <div 
        className="flex items-center justify-between border-b pb-3 border-slate-200/50 cursor-pointer group/header"
        onClick={onToggleExpand}
      >
        <h3 className={`text-xs font-black uppercase tracking-widest flex items-center ${isDarkMode ? 'text-white/70' : 'text-slate-950'}`}>
          <span className={`mr-2 transition-transform duration-300 ${isExpanded ? 'rotate-0' : '-rotate-90'}`}>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
          </span>
          <svg className="w-4 h-4 mr-3 opacity-60 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          Contactos de Emergencia
        </h3>
      </div>

      {isExpanded && (
        <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className={`${isDarkMode ? 'bg-slate-900/40 border-blue-900/40' : 'bg-slate-50/10 border-slate-200/60'} p-7 rounded-xl border flex flex-col gap-4 shadow-sm`}>

            {/* Contacto de Emergencia del Perfil */}
            {(emergency.userProfile?.emergencyContactName || emergency.userProfile?.emergencyContactPhone) && (
              <div className={`${isDarkMode ? 'bg-blue-950/40 border-blue-800' : 'bg-slate-50 border-slate-200'} p-4 rounded-xl border`}>
                <div className="text-base">
                  <div className={`font-black flex items-center gap-2 ${classes.textPrimary} mb-1`}>
                    <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    {emergency.userProfile.emergencyContactName || 'Contacto de Emergencia'}
                  </div>
                  {emergency.userProfile.emergencyContactPhone && (
                    <div className={`text-base flex items-center gap-2 ${classes.textSecondary} font-mono`}>
                      <svg className="w-3.5 h-3.5 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      {emergency.userProfile.emergencyContactPhone}
                    </div>
                  )}
                  <div className={`text-xs ${classes.textTertiary} mt-1`}>
                    Configurado en perfil de usuario
                  </div>
                </div>
              </div>
            )}

            {/* Contactos enviados por SMS */}
            {emergency.contacts && emergency.contacts.length > 0 && emergency.contacts.some((contact: any) => contact.phone && contact.phone.trim() !== '') && (
              <div className="mt-2">
                <div className={`text-base font-semibold ${classes.textSecondary} mb-3`}>
                  📱 Notificados por SMS:
                </div>
                <div className="space-y-3">
                  {emergency.contacts
                    .filter((contact: any) => contact.phone && contact.phone.trim() !== '')
                    .map((contact: any, idx: number) => (
                      <div key={idx} className={`${isDarkMode ? 'bg-slate-950/40 border-slate-800' : 'bg-white border-slate-100'} p-3 rounded-lg border`}>
                        <div className={`font-black ${classes.textPrimary}`}>{contact.name || 'Sin nombre'}</div>
                        <div className={`text-sm flex items-center gap-2 ${classes.textSecondary} font-mono`}>
                          <svg className="w-3.5 h-3.5 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          {contact.phone}
                        </div>
                        {contact.relationship && (
                          <div className={`text-[10px] uppercase tracking-wider font-bold opacity-40 ${classes.textTertiary} mt-1`}>{contact.relationship}</div>
                        )}
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default EmergencyContactsSection;
