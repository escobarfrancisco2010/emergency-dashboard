import React, { useState } from 'react';
import { Emergency } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import { useUser } from '../contexts/UserContext';

interface OperatorActionsPanelProps {
  emergency: Emergency | null;
  onAction?: (action: string, data?: any) => void;
  isVisible: boolean;
  isExpanded: boolean;
  setIsExpanded: (expanded: boolean) => void;
  isDetailsCollapsed?: boolean;
}

const OperatorActionsPanel: React.FC<OperatorActionsPanelProps> = ({
  emergency,
  onAction,
  isVisible,
  isExpanded,
  setIsExpanded,
  isDetailsCollapsed = false
}) => {
  const { isDarkMode } = useTheme();
  const { currentUser } = useUser();
  const [notes, setNotes] = useState('');
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Mantenemos una copia local de la emergencia para que al cerrarse (cuando emergency sea null)
  // el contenido no desaparezca instantáneamente y se vea la animación de salida.
  const [safeEmergency, setSafeEmergency] = useState<Emergency | null>(null);

  React.useEffect(() => {
    if (emergency) {
      setSafeEmergency(emergency);
    }
  }, [emergency]);

  // Auto-clear notes when emergency changes
  React.useEffect(() => {
    if (emergency?.id) {
      setNotes('');
    }
  }, [emergency?.id]);

  // Renderizamos basándonos en safeEmergency para estabilidad visual durante transiciones
  const displayEmergency = emergency || safeEmergency;

  if (!displayEmergency) return null;

  const isPending = displayEmergency.status === 'pending_confirmation';
  const isResolved = displayEmergency.status === 'resolved' || displayEmergency.status === 'cancelled';
  const isActive = displayEmergency.status === 'active';
  const isAttending = displayEmergency.status === 'attending';

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`fixed z-[1070] bottom-6 shadow-[0_0_50px_-12px_rgba(0,0,0,0.8)] flex flex-col rounded-[2.5rem] border backdrop-blur-[50px]
        ${isDarkMode ? 'bg-zinc-950/60 border-white/5' : 'bg-white/90 border-slate-200'}
        ${isVisible ? 'opacity-100 visible translate-y-0 scale-100' : 'opacity-0 invisible pointer-events-none translate-y-4 scale-95'}
        ${isHovered ? 'opacity-100' : 'opacity-90'}
        ${isDetailsCollapsed ? 'right-2 md:right-4 left-auto' : ''}`}
      style={{
        left: isDetailsCollapsed ? 'auto' : `calc(var(--sidebar-w, 80px) + (100vw - var(--sidebar-w, 80px) - 32vw - 440px) * 0.8)`,
        width: '440px',
        right: isDetailsCollapsed ? '1rem' : 'auto',
        maxHeight: isVisible ? (isExpanded ? (isFocused || notes.trim() ? '600px' : '480px') : '80px') : '0px',
        overflow: 'hidden',
        transition: isVisible 
          ? 'max-height 400ms ease-in-out, left 400ms ease-in-out, right 400ms ease-in-out' 
          : 'none'
      }}
    >
      {/* Header Simplificado - TODO EL ÁREA CLICABLE */}
      <div 
        onClick={() => setIsExpanded(!isExpanded)}
        className={`flex items-center justify-between p-4 px-6 min-h-[90px] shrink-0 border-b ${isDarkMode ? 'border-white/5' : 'border-slate-100'} cursor-pointer group/header`}
      >
        <div className="flex items-center gap-5 flex-1 overflow-hidden h-full">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border shadow-inner ${isActive ? 'bg-red-500/10 border-red-500/30 text-red-500 animate-pulse' : isAttending ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500' : isPending ? 'bg-blue-500/10 border-blue-500/30 text-blue-500 animate-pulse' : 'bg-slate-500/10 border-slate-500/30 text-slate-500'}`}>
            {isActive ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            ) : isAttending ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            ) : (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )}
          </div>

          <div className="flex flex-col shrink-0 min-w-[120px]">
            <h2 className={`text-[11px] font-black uppercase tracking-[0.2em] flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <span className="opacity-20">#</span>{displayEmergency.id.split('_').slice(1).join('_') || displayEmergency.id.substring(0, 6)}
            </h2>
            <span className={`text-[8px] font-black tracking-[0.3em] uppercase mt-1 ${isActive ? 'text-red-500' : isAttending ? 'text-emerald-500' : 'text-blue-500'}`}>
              {isPending ? 'ESPERANDO SELECCIÓN' : isResolved ? 'INCIDENTE CERRADO' : isAttending ? 'GESTIÓN TÁCTICA' : 'ALERTA DE EMERGENCIA'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className={`transition-transform duration-[400ms] ease-in-out ${isExpanded 
            ? `rotate-180 ${isDarkMode ? 'text-white' : 'text-slate-950'}` 
            : `${isDarkMode ? 'text-white/30' : 'text-slate-300'} ${isDarkMode ? 'group-hover/header:text-white' : 'group-hover/header:text-slate-950'}`}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 15l7-7 7 7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Cuerpo Táctico Expandible */}
      <div className={`overflow-hidden transition-all duration-[400ms] ease-in-out ${isExpanded ? 'opacity-100 p-8 py-6' : 'opacity-0 h-0 overflow-hidden pointer-events-none'}`}>
        <div className="flex flex-col gap-6">
          
          {/* Registro Operativo - ANCHO COMPLETO */}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              <label className={`text-[10px] font-black uppercase tracking-[0.4em] whitespace-nowrap ${isDarkMode ? 'text-white/20' : 'text-slate-400'}`}>COMANDOS RÁPIDOS</label>
              <div className="flex flex-wrap gap-3">
                {[
                  { label: 'En Camino', status: 'EN CAMINO', icon: <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" /></svg>, color: isDarkMode ? 'border-blue-500/30 text-blue-400 bg-blue-500/5 hover:bg-blue-500/20' : 'border-slate-200 text-slate-600 bg-white hover:bg-slate-50' },
                  { label: 'En Lugar', status: 'LLEGÓ', icon: <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>, color: 'border-emerald-500/30 text-emerald-500 bg-emerald-500/5 hover:bg-emerald-500/20' },
                  { label: 'Refuerzos', status: 'REFUERZOS', icon: <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" /></svg>, color: isDarkMode ? 'border-cyan-500/30 text-cyan-400 bg-cyan-500/5 hover:bg-cyan-500/20' : 'border-slate-200 text-slate-600 bg-white hover:bg-slate-50' }
                ].map((badge, i) => (
                  <button 
                    key={i}
                    disabled={!isAttending || isPending}
                    onClick={() => onAction?.('dashboard_response', { emergencyId: displayEmergency.id, message: badge.label, status: badge.status })}
                    className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all active:scale-95 whitespace-nowrap flex items-center gap-2 shadow-sm
                      ${badge.color}
                      ${(!isAttending || isPending) ? 'opacity-20 cursor-not-allowed border-dashed' : ''}`}
                  >
                    {badge.icon}
                    {badge.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative group/terminal">
              <div className={`absolute top-4 left-6 text-[10px] font-black tracking-widest ${isDarkMode ? 'text-blue-500/50' : 'text-slate-400'} uppercase pointer-events-none transition-opacity ${isFocused || notes.trim() ? 'opacity-100' : 'opacity-0'}`}>
                SYS_LOG_ENTRY {'>>'}
              </div>
              <textarea
                id="action-notes"
                rows={3}
                disabled={isResolved || isPending}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                className={`w-full rounded-2xl border p-6 ${isFocused || notes.trim() ? 'pt-10' : ''} text-sm outline-none transition-all resize-none shadow-inner scrollbar-none font-mono tracking-tight
                  ${isDarkMode 
                    ? 'border-white/5 bg-slate-950/40 text-blue-400 focus:border-blue-500/20 focus:bg-slate-950/60' 
                    : 'border-slate-200 bg-slate-50 text-slate-800 focus:border-slate-300 focus:bg-white'}`}
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                placeholder={isPending ? ">>> AGUARDANDO RESPUESTA DEL EMISOR..." : isResolved ? ">>> INCIDENCIA FINALIZADA." : ">>> Describa el reporte de campo..."}
                value={isResolved ? (displayEmergency.resolutionNotes || displayEmergency.cancellationReason || '') : notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <style dangerouslySetInnerHTML={{ __html: `
                #action-notes::-webkit-scrollbar {
                  display: none;
                }
              `}} />
              
              <div className={`flex justify-end overflow-hidden transition-all duration-500 ${isFocused || notes.trim() ? 'max-h-20 mt-4 opacity-100' : 'max-h-0 mt-0 opacity-0'}`}>
                <button
                  disabled={!isAttending || isPending || !notes.trim()}
                  onClick={() => {
                    if (notes.trim()) {
                      onAction?.('comment', { emergencyId: displayEmergency.id, notes: notes.trim() });
                      setNotes('');
                    }
                  }}
                  className={`px-10 py-3 rounded-2xl transition-all font-black uppercase text-[10px] tracking-[0.2em] border shadow-xl flex items-center gap-3
                    ${(!isAttending || isPending || !notes.trim()) 
                      ? (isDarkMode ? 'opacity-20 cursor-not-allowed bg-white/5 border-white/5 text-white/10' : 'opacity-20 cursor-not-allowed bg-slate-100 border-slate-100 text-slate-300') 
                      : (isDarkMode ? 'bg-white/5 border-white/10 text-white/60 hover:bg-white/10 hover:text-white hover:border-white/20 active:scale-95' : 'bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200 hover:text-slate-900 active:scale-95')}`}
                >
                  Transmitir Log
                </button>
              </div>
            </div>
          </div>

          {/* Botones de Acción (Footer) */}
          <div className={`flex gap-4 overflow-hidden transition-all duration-500 ${(isActive || isPending || (isAttending && (isFocused || notes.trim()))) ? `max-h-24 pt-6 border-t ${isDarkMode ? 'border-white/5' : 'border-slate-100'} opacity-100` : 'max-h-0 pt-0 border-t-0 opacity-0'}`}>
            {isActive ? (
              <button
                onClick={() => onAction?.('attend', { emergencyId: displayEmergency.id, notes: 'Gestión iniciada' })}
                className={`flex-1 px-8 py-5 rounded-2xl font-black uppercase tracking-[0.4em] transition-all active:scale-[0.98] text-[11px] border shadow-2xl flex items-center justify-center gap-4
                  ${isDarkMode 
                    ? 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500 hover:shadow-emerald-500/40' 
                    : 'bg-emerald-500 border-emerald-600 text-white hover:bg-emerald-600 shadow-emerald-500/20'}`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Iniciar Gestión
              </button>
            ) : isAttending ? (
              <>
                <button
                  onClick={() => onAction?.('resolve_pending', { emergencyId: displayEmergency.id, notes: notes })}
                  className="flex-1 px-8 py-5 bg-emerald-600/10 border border-emerald-500/30 text-emerald-500 rounded-2xl font-black uppercase tracking-[0.3em] hover:bg-emerald-600 hover:text-white transition-all active:scale-[0.98] text-[10px] shadow-xl shadow-emerald-500/10 flex items-center justify-center gap-4"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Solicitar Cierre
                </button>
                <button
                  onClick={() => onAction?.('cancel', { emergencyId: displayEmergency.id, notes: notes.trim() })}
                  className="flex-1 px-8 py-5 rounded-2xl border border-red-500/20 bg-red-500/5 text-red-500 hover:bg-red-500 hover:text-white transition-all font-black uppercase text-[10px] tracking-[0.3em] active:scale-[0.98] flex items-center justify-center gap-3"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                  </svg>
                  Anular
                </button>
              </>
            ) : isPending ? (
              <div className="flex gap-4">
                <button
                  onClick={() => {
                    const action = displayEmergency.pendingAction === 'cancel' ? 'emergency_force_cancel' : 'emergency_force_resolve';
                    onAction?.(action, { emergencyId: displayEmergency.id, notes: notes.trim() || 'Cierre forzado' });
                  }}
                  className={`flex-1 px-6 py-4 rounded-2xl font-black uppercase tracking-[0.2em] transition-all active:scale-[0.98] text-[9px] border shadow-xl flex items-center justify-center gap-3
                    ${isDarkMode 
                      ? 'bg-amber-600/10 border-amber-500/30 text-amber-500 hover:bg-amber-600 hover:text-white' 
                      : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100 shadow-amber-500/10'}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  Forzar Cierre
                </button>
                <button
                  onClick={() => onAction?.('emergency_reject_finalization', { emergencyId: displayEmergency.id })}
                  className={`flex-1 px-6 py-4 rounded-2xl font-black uppercase tracking-[0.2em] transition-all active:scale-[0.98] text-[9px] border shadow-xl flex items-center justify-center gap-3
                    ${isDarkMode 
                      ? 'bg-blue-600/10 border-blue-500/30 text-blue-400 hover:bg-blue-600 hover:text-white' 
                      : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100 shadow-blue-500/10'}`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M11 15l-3-3m0 0l3-3m-3 3h8M3 12a9 9 0 1118 0 9 9 0 0118 0z" />
                  </svg>
                  Re-atender
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OperatorActionsPanel;
