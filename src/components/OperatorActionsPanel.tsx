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
}

const OperatorActionsPanel: React.FC<OperatorActionsPanelProps> = ({
  emergency,
  onAction,
  isVisible,
  isExpanded,
  setIsExpanded
}) => {
  const { isDarkMode } = useTheme();
  const { currentUser } = useUser();
  const [notes, setNotes] = useState('');
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  // Auto-clear notes when emergency changes
  React.useEffect(() => {
    setNotes('');
  }, [emergency?.id]);

  if (!emergency || !isVisible) return null;

  const isPending = emergency.status === 'pending_confirmation';
  const isResolved = emergency.status === 'resolved' || emergency.status === 'cancelled';
  const isActive = emergency.status === 'active';
  const isAttending = emergency.status === 'attending';

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`fixed z-[1070] bottom-6 shadow-[0_0_50px_-12px_rgba(0,0,0,0.8)] flex flex-col rounded-[2.5rem] border backdrop-blur-[50px] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]
        ${isDarkMode ? 'bg-zinc-950/60 border-white/5' : 'bg-white/90 border-slate-200'}
        ${isVisible ? 'translate-y-0' : 'translate-y-12 opacity-0 pointer-events-none'}
        ${isHovered ? 'opacity-100 scale-[1.002]' : 'opacity-90 scale-100'}`}
      style={{
        left: 'calc(var(--sidebar-w, 80px) + (100vw - var(--sidebar-w, 80px) - 40vw) * 0.04)',
        width: 'calc((100vw - var(--sidebar-w, 80px) - 40vw) * 0.92)',
        height: isExpanded ? 'auto' : '80px',
        maxHeight: isExpanded ? (isFocused || notes.trim() ? '600px' : '480px') : '80px'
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
              <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-red-500 animate-pulse' : isAttending ? 'bg-emerald-500' : isPending ? 'bg-slate-400 opacity-50' : 'bg-green-500'}`}></span>
              ID: #{emergency.id.split('_')[1] || emergency.id.substring(0, 6)}
            </h2>
            <span className={`text-[8px] font-mono font-bold tracking-[0.2em] uppercase mt-0.5 ${isDarkMode ? 'text-white/30' : 'text-slate-400'}`}>
              {isPending ? 'PENDIENTE' : isResolved ? 'CERRADA' : isAttending ? 'EN GESTIÓN' : 'ATENCIÓN'}
            </span>
          </div>

          {!isExpanded && (isActive || isAttending) && (
            <div className="flex-1 flex justify-center px-4 overflow-hidden">
              <div className={`flex items-center gap-2 animate-in fade-in slide-in-from-top-2 duration-500 border-x ${isDarkMode ? 'border-white/10' : 'border-slate-100'} px-6`}>
                   {[
                     { label: 'En Camino', status: 'EN CAMINO', color: isDarkMode ? 'border-blue-500/30 text-blue-400 bg-blue-500/5 hover:bg-blue-500/20' : 'border-slate-300 text-slate-700 bg-slate-100 hover:bg-slate-200' },
                     { label: 'En Lugar', status: 'En Lugar', color: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/20' },
                     { label: 'Refuerzos', status: 'REFUERZOS', color: isDarkMode ? 'border-cyan-500/30 text-cyan-400 bg-cyan-500/5 hover:bg-cyan-500/20' : 'border-slate-300 text-slate-700 bg-slate-100 hover:bg-slate-200' }
                   ].map((btn, i) => (
                     <button
                      key={i}
                      disabled={!isAttending}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAction?.('dashboard_response', { emergencyId: emergency.id, message: btn.label, status: btn.status });
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[8px] font-black uppercase border transition-all active:scale-95 whitespace-nowrap ${btn.color} ${!isAttending ? 'opacity-20 cursor-not-allowed' : ''}`}
                    >
                      {btn.label}
                    </button>
                   ))}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-6">
          <div className={`transition-transform duration-500 ${isExpanded 
            ? `rotate-180 ${isDarkMode ? 'text-white' : 'text-slate-950'}` 
            : `${isDarkMode ? 'text-white/30' : 'text-slate-300'} ${isDarkMode ? 'group-hover/header:text-white' : 'group-hover/header:text-slate-950'}`}`}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Cuerpo Táctico Expandible */}
      <div className={`overflow-hidden transition-all duration-500 ${isExpanded ? 'opacity-100 p-8 py-6' : 'opacity-0 h-0 overflow-hidden pointer-events-none'}`}>
        <div className="flex flex-col gap-6">
          
          {/* Registro Operativo - ANCHO COMPLETO */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <label className={`text-[10px] font-black uppercase tracking-[0.4em] whitespace-nowrap ${isDarkMode ? 'text-white/20' : 'text-slate-300'}`}>TERMINAL</label>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {[
                  { label: 'En Camino', status: 'EN CAMINO', color: isDarkMode ? 'border-blue-500/30 text-blue-400 bg-blue-500/5 hover:bg-blue-500/20' : 'border-slate-300 text-slate-700 bg-slate-100 hover:bg-slate-200' },
                  { label: 'En Lugar', status: 'LLEGÓ', color: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5 hover:bg-emerald-500/20' },
                  { label: 'Refuerzos', status: 'REFUERZOS', color: isDarkMode ? 'border-cyan-500/30 text-cyan-400 bg-cyan-500/5 hover:bg-cyan-500/20' : 'border-slate-300 text-slate-700 bg-slate-100 hover:bg-slate-200' }
                ].map((badge, i) => (
                  <button 
                    key={i}
                    disabled={!isAttending || isPending}
                    onClick={() => onAction?.('dashboard_response', { emergencyId: emergency.id, message: badge.label, status: badge.status })}
                    className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border transition-all active:scale-95 whitespace-nowrap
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
                value={isResolved ? (emergency.resolutionNotes || emergency.cancellationReason || '') : notes}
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
                      onAction?.('comment', { emergencyId: emergency.id, notes: notes.trim() });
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
          <div className={`flex gap-4 overflow-hidden transition-all duration-500 ${isAttending && (isFocused || notes.trim()) ? `max-h-24 pt-6 border-t ${isDarkMode ? 'border-white/5' : 'border-slate-100'} opacity-100` : 'max-h-0 pt-0 border-t-0 opacity-0'}`}>
            {isActive ? (
              <button
                onClick={() => onAction?.('attend', { emergencyId: emergency.id, notes: 'Gestión iniciada' })}
                className={`flex-1 px-8 py-4 rounded-2xl font-black uppercase tracking-[0.3em] hover:bg-opacity-20 transition-all active:scale-[0.98] text-[10px] border ${isDarkMode ? 'bg-white/10 text-white border-white/10 hover:bg-white/20' : 'bg-slate-100 text-slate-900 border-slate-200 hover:bg-slate-200'}`}
              >
                Atender Incidencia
              </button>
            ) : isAttending ? (
              <>
                <button
                  onClick={() => onAction?.('resolve_pending', { emergencyId: emergency.id, notes: notes })}
                  className="flex-1 px-8 py-4 bg-emerald-600/10 border border-emerald-500/30 text-emerald-500 rounded-2xl font-black uppercase tracking-[0.3em] hover:bg-emerald-600 hover:text-white transition-all active:scale-[0.98] text-[10px] shadow-xl shadow-emerald-500/10 flex items-center justify-center gap-3"
                >
                  Solicitar Cierre
                </button>
                <button
                  onClick={() => onAction?.('cancel', { emergencyId: emergency.id, notes: notes.trim() })}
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
