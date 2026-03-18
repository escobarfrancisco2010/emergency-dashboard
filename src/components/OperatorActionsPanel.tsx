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
        left: isDetailsCollapsed ? 'auto' : `calc(var(--sidebar-w, 80px) + (100vw - var(--sidebar-w, 80px) - 32vw - 380px) * 0.8)`,
        width: '380px',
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
        className={`flex items-center justify-between p-4 px-6 min-h-[80px] shrink-0 border-b ${isDarkMode ? 'border-white/5' : 'border-slate-100'} cursor-pointer group/header`}
      >
        <div className="flex items-center gap-4 flex-1 overflow-hidden h-full">
          <div className="flex flex-col shrink-0 min-w-[100px]">
            <h2 className={`text-[10px] font-black uppercase tracking-[0.1em] flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-red-500 animate-pulse' : isAttending ? 'bg-emerald-500' : isPending ? 'bg-blue-500 animate-pulse' : 'bg-green-500'}`}></span>
              ID: #{displayEmergency.id.split('_')[1] || displayEmergency.id.substring(0, 6)}
            </h2>
            <span className={`text-[8px] font-mono font-bold tracking-[0.2em] uppercase mt-0.5 ${isDarkMode ? 'text-white/30' : 'text-slate-400'}`}>
              {isPending ? 'ESPERANDO SELECCIÓN' : isResolved ? 'CERRADA' : isAttending ? 'EN GESTIÓN' : 'ATENCIÓN'}
            </span>
          </div>

          {/* Botones del Header removidos para evitar redundancia con el panel expandido */}
        </div>

        <div className="flex items-center gap-6">
          <div className={`transition-transform duration-[400ms] ease-in-out ${isExpanded 
            ? `rotate-180 ${isDarkMode ? 'text-white' : 'text-slate-950'}` 
            : `${isDarkMode ? 'text-white/30' : 'text-slate-300'} ${isDarkMode ? 'group-hover/header:text-white' : 'group-hover/header:text-slate-950'}`}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Cuerpo Táctico Expandible */}
      <div className={`overflow-hidden transition-all duration-[400ms] ease-in-out ${isExpanded ? 'opacity-100 p-8 py-6' : 'opacity-0 h-0 overflow-hidden pointer-events-none'}`}>
        <div className="flex flex-col gap-6">
          
          {/* Registro Operativo - ANCHO COMPLETO */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3">
              <label className={`text-[10px] font-black uppercase tracking-[0.4em] whitespace-nowrap ${isDarkMode ? 'text-white/20' : 'text-slate-300'}`}>TERMINAL</label>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'En Camino', status: 'EN CAMINO', color: isDarkMode ? 'border-blue-500/30 text-blue-400 bg-blue-500/5 hover:bg-blue-500/20' : 'border-slate-300 text-slate-700 bg-slate-100 hover:bg-slate-200' },
                  { label: 'En Lugar', status: 'LLEGÓ', color: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/20' },
                  { label: 'Refuerzos', status: 'REFUERZOS', color: isDarkMode ? 'border-cyan-500/30 text-cyan-400 bg-cyan-500/5 hover:bg-cyan-500/20' : 'border-slate-300 text-slate-700 bg-slate-100 hover:bg-slate-200' }
                ].map((badge, i) => (
                  <button 
                    key={i}
                    disabled={!isAttending || isPending}
                    onClick={() => onAction?.('dashboard_response', { emergencyId: displayEmergency.id, message: badge.label, status: badge.status })}
                    className={`px-3 py-1.5 rounded-full text-[8.5px] font-black uppercase tracking-widest border transition-all active:scale-95 whitespace-nowrap
                      ${badge.color}
                      ${(!isAttending || isPending) ? 'opacity-20 cursor-not-allowed' : ''}`}
                  >
                    {badge.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <textarea
                id="action-notes"
                rows={2}
                disabled={isResolved || isPending}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                className={`w-full rounded-2xl border p-6 text-sm outline-none transition-all resize-none shadow-inner scrollbar-none 
                  ${isDarkMode ? 'border-white/5 bg-white/[0.02] text-white/90 focus:border-white/10 focus:bg-white/[0.04]' : 'border-slate-200 bg-slate-50 text-slate-800 focus:border-slate-300 focus:bg-white'}`}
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
          <div className={`flex gap-4 overflow-hidden transition-all duration-500 ${(isActive || (isAttending && (isFocused || notes.trim()))) ? `max-h-24 pt-6 border-t ${isDarkMode ? 'border-white/5' : 'border-slate-100'} opacity-100` : 'max-h-0 pt-0 border-t-0 opacity-0'}`}>
            {isActive ? (
              <button
                onClick={() => onAction?.('attend', { emergencyId: displayEmergency.id, notes: 'Gestión iniciada' })}
                className={`flex-1 px-8 py-4 rounded-2xl font-black uppercase tracking-[0.3em] transition-all active:scale-[0.98] text-[11px] border shadow-xl shadow-emerald-500/20
                  ${isDarkMode 
                    ? 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-500 hover:shadow-emerald-500/40' 
                    : 'bg-emerald-500 border-emerald-600 text-white hover:bg-emerald-600'}`}
              >
                Iniciar Gestión
              </button>
            ) : isAttending ? (
              <>
                <button
                  onClick={() => onAction?.('resolve_pending', { emergencyId: displayEmergency.id, notes: notes })}
                  className="flex-1 px-8 py-4 bg-emerald-600/10 border border-emerald-500/30 text-emerald-500 rounded-2xl font-black uppercase tracking-[0.3em] hover:bg-emerald-600 hover:text-white transition-all active:scale-[0.98] text-[10px] shadow-xl shadow-emerald-500/10 flex items-center justify-center gap-3"
                >
                  Solicitar Cierre
                </button>
                <button
                  onClick={() => onAction?.('cancel', { emergencyId: displayEmergency.id, notes: notes.trim() })}
                  className="px-10 py-4 rounded-2xl border border-red-500/20 bg-red-500/5 text-red-500 hover:bg-red-500 hover:text-white transition-all font-black uppercase text-[10px] tracking-[0.3em] active:scale-[0.98]"
                >
                  Anular
                </button>
              </>
            ) : isPending ? (
              <div className={`flex-1 text-center py-4 rounded-2xl border border-dashed ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                <p className={`text-[10px] font-black uppercase tracking-[0.3em] animate-pulse ${isDarkMode ? 'text-white/20' : 'text-slate-300'}`}>
                  Esperando confirmación...
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OperatorActionsPanel;
