import React, { useState, useEffect, useRef } from 'react';
import { Emergency } from '../../types';
import { useTheme } from '../../contexts/ThemeContext';
import { getThemeClasses } from '../../utils/themeUtils';
import { parseDate } from '../../utils/dateUtils';

// Componente interno para manejar la animación de revelado al hacer scroll
const ChronologyItem: React.FC<{ children: React.ReactNode, isLast?: boolean, isDarkMode: boolean }> = ({ children, isLast, isDarkMode }) => {
  const [isVisible, setIsVisible] = useState(false);
  const domRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => setIsVisible(entry.isIntersecting));
    }, { threshold: 0.1 });

    const currentRef = domRef.current;
    if (currentRef) observer.observe(currentRef);

    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, []);

  return (
    <div
      ref={domRef}
      className={`chronology-item relative ${isVisible ? 'chronology-item-visible' : 'chronology-item-hidden'}`}
    >
      {!isLast && (
        <div className={`absolute left-[18.5px] top-[48px] bottom-[-32px] w-0 border-l-[1px] border-solid ${isDarkMode ? 'border-blue-500/10' : 'border-slate-300/30'} pointer-events-none z-0`}></div>
      )}
      <div className="relative z-10">
        {children}
      </div>
    </div>
  );
};

interface EmergencyChronologySectionProps {
  emergency: Emergency;
  isExpanded: boolean;
  onToggleExpand: () => void;
  scrollTrigger?: number;
}

const EmergencyChronologySection: React.FC<EmergencyChronologySectionProps> = ({
  emergency,
  isExpanded,
  onToggleExpand,
  scrollTrigger
}) => {
  const { isDarkMode } = useTheme();
  const classes = getThemeClasses(isDarkMode);
  
  const [chronologyLimit, setChronologyLimit] = useState(5);
  const chronologyRef = useRef<HTMLDivElement>(null);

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

  // Detector de scroll para auto-colapsar la cronología si se sale de vista
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting && chronologyLimit > 5) {
          setChronologyLimit(5);
        }
      },
      { threshold: 0 }
    );

    const currentRef = chronologyRef.current;
    if (currentRef) observer.observe(currentRef);

    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, [chronologyLimit]);

  // Efecto para scroll automático disparado desde el mapa
  useEffect(() => {
    if (scrollTrigger && scrollTrigger > 0 && chronologyRef.current) {
      chronologyRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [scrollTrigger]);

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
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Cronología Técnica del Evento
        </h3>
      </div>

      {isExpanded && (
        <div className="space-y-10 relative z-10 px-2 animate-in fade-in slide-in-from-top-2 duration-300">
          {(() => {
            const items: React.ReactNode[] = [];

            // 1. Activación
            items.push(
              <ChronologyItem key="activation" isDarkMode={isDarkMode} isLast={!emergency.attendingAt && (!emergency.comments || emergency.comments.length === 0) && !emergency.resolvedAt && !emergency.cancelledAt}>
                <div className="flex items-start space-x-5">
                  <div className={`w-[38px] h-[38px] rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-slate-950 border-blue-900/30 text-blue-500/80' : 'bg-white border-blue-100 text-blue-500 shadow-blue-50'}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                  </div>
                  <div className="pt-1 flex-1">
                    <div className="flex justify-between items-baseline gap-4 mb-0.5">
                      <div className={`text-[9px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/30' : 'text-slate-400'} truncate`}>Inicio de Alerta</div>
                      <div className={`text-xs font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>{formatTime(emergency.activatedAt)}</div>
                    </div>
                    <div className={`text-sm font-black ${isDarkMode ? 'text-blue-50/90' : classes.textPrimary}`}>Alerta Activada</div>
                    <div className={`text-[9px] font-black uppercase tracking-widest opacity-40 ${isDarkMode ? 'text-blue-300' : classes.textSecondary}`}>Protocolo: {emergency.triggerType}</div>
                  </div>
                </div>
              </ChronologyItem>
            );

            // 2. Atención
            if (emergency.attendingAt) {
              items.push(
                <ChronologyItem key="attending" isDarkMode={isDarkMode} isLast={(!emergency.comments || emergency.comments.length === 0) && !emergency.resolvedAt && !emergency.cancelledAt}>
                  <div className="flex items-start space-x-5">
                    <div className={`w-[38px] h-[38px] rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-slate-950 border-blue-900/30 text-blue-500/80' : 'bg-slate-50 border-slate-200 text-slate-600 shadow-none'}`}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div className="pt-1 flex-1">
                      <div className="flex justify-between items-baseline gap-4 mb-0.5">
                        <div className={`text-[9px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/30' : 'text-slate-400'} truncate`}>Respuesta / Atención</div>
                        <div className={`text-xs font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>{formatTime(emergency.attendingAt)}</div>
                      </div>
                      <div className={`text-sm font-black ${isDarkMode ? 'text-blue-50/90' : classes.textPrimary}`}>
                        En curso por {emergency.assignedOperator ? `@${emergency.assignedOperator}` : 'Operador'}
                      </div>
                    </div>
                  </div>
                </ChronologyItem>
              );
            }

            // 3. Comentarios
            if (emergency.comments && emergency.comments.length > 0) {
              emergency.comments.forEach((comment: any, idx: number) => {
                items.push(
                  <ChronologyItem
                    key={`comment-${idx}`}
                    isDarkMode={isDarkMode}
                    isLast={idx === emergency.comments!.length - 1 && !emergency.resolvedAt && !emergency.cancelledAt}
                  >
                    <div className="flex items-start space-x-5">
                      <div className={`w-[38px] h-[38px] rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${isDarkMode ? 'bg-slate-950 border-blue-900/20 text-blue-500/30' : 'bg-slate-50 border-slate-200 text-slate-500 shadow-none'}`}>
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                      </div>
                      <div className="pt-1 flex-1">
                        <div className="flex justify-between items-baseline gap-4 mb-0.5">
                          <div className={`text-[9px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/30' : 'text-slate-400'} truncate`}>Gestión: @{comment.operator}</div>
                          <div className={`text-xs font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white/40' : 'text-slate-400'}`}>{formatTime(comment.timestamp)}</div>
                        </div>
                        <div className={`mt-2 py-3 px-4 rounded-xl border font-mono text-xs break-words whitespace-pre-wrap leading-relaxed shadow-sm
                          ${isDarkMode
                            ? 'bg-slate-950/20 border-white/5 text-white/70'
                            : 'bg-slate-50 border-black/5 text-slate-700'}`}>
                          {comment.text && comment.text.includes('RESPUESTA RÁPIDA:') ? (
                            <>
                              <span className={`font-black tracking-widest ${isDarkMode ? 'text-cyan-500/80' : 'text-slate-950'}`}>
                                RESPUESTA RÁPIDA:
                              </span>
                              <br />
                              <div className="mt-1 text-sm font-bold">
                                {comment.text.split('RESPUESTA RÁPIDA:')[1]?.trim()}
                              </div>
                            </>
                          ) : (
                            comment.text
                          )}
                        </div>
                      </div>
                    </div>
                  </ChronologyItem>
                );
              });
            }

            // 4. Resolución
            if (emergency.resolvedAt || emergency.cancelledAt) {
              items.push(
                <ChronologyItem key="resolution" isDarkMode={isDarkMode} isLast={true}>
                  <div className="flex items-start space-x-5">
                    <div className={`w-[38px] h-[38px] rounded-lg flex items-center justify-center shrink-0 border shadow-sm ${
                      emergency.status === 'resolved' 
                        ? (isDarkMode ? 'bg-slate-950 border-green-900/30 text-green-500/80' : 'bg-white border-green-100 text-green-600 shadow-green-50') 
                        : (isDarkMode ? 'bg-slate-950 border-red-900/30 text-red-500/80' : 'bg-white border-red-100 text-red-600 shadow-red-50')
                    }`}>
                      {emergency.resolvedAt ?
                        <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg> :
                        <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                      }
                    </div>
                    <div className="pt-1 flex-1">
                      <div className="flex justify-between items-baseline gap-4 mb-0.5">
                        <div className={`text-[9px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white/30' : classes.textSecondary} truncate`}>Finalización</div>
                        <div className={`text-xs font-mono font-bold whitespace-nowrap shrink-0 ${isDarkMode ? 'text-white/40' : classes.textSecondary}`}>
                          {formatTime(emergency.resolvedAt || emergency.cancelledAt || '')}
                        </div>
                      </div>
                      <div className={`text-sm font-black ${
                        emergency.status === 'resolved' 
                          ? (isDarkMode ? 'text-green-400' : 'text-green-700') 
                          : (isDarkMode ? 'text-red-400' : 'text-red-700')
                      }`}>
                        {emergency.status === 'resolved' ? 'Emergencia Resuelta' : 'Emergencia Anulada'}
                      </div>
                      <div className={`mt-2 py-3 px-4 rounded-xl border font-mono text-[11px] break-words whitespace-pre-wrap leading-relaxed shadow-sm
                        ${emergency.status === 'resolved'
                          ? (isDarkMode ? 'bg-slate-950/20 border-green-500/20 text-white/70' : 'bg-green-50/20 border-green-600/10 ' + classes.textSecondary)
                          : (isDarkMode ? 'bg-slate-950/20 border-red-500/20 text-white/70' : 'bg-red-50/20 border-red-600/10 ' + classes.textSecondary)
                        }`}>
                        {emergency.resolutionNotes || emergency.cancellationReason}
                      </div>
                    </div>
                  </div>
                </ChronologyItem>
              );
            }

            // Lógica de colapso inteligente y carga incremental
            if (items.length > 5) {
              const visibleItems = items.slice(0, chronologyLimit);
              const remainingCount = items.length - chronologyLimit;

              return (
                <div ref={chronologyRef} className="space-y-10">
                  {visibleItems}
                  {remainingCount > 0 && (
                    <div className="relative py-2 flex justify-center animate-in fade-in slide-in-from-top-4 duration-500">
                      <div className={`absolute left-[18.5px] top-[-48px] bottom-[-24px] w-0 border-l-[1px] border-solid ${isDarkMode ? 'border-blue-500/10' : 'border-blue-600/10'} pointer-events-none z-0`}></div>
                      <button
                        onClick={() => setChronologyLimit(prev => prev + 5)}
                        className={`relative z-10 ml-[46px] self-start px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.2em] transition-all shadow-md flex items-center gap-3 active:scale-95
                          ${isDarkMode ? 'bg-slate-800 hover:bg-slate-700 text-blue-400 border border-blue-900/50' : 'bg-white hover:bg-slate-50 text-slate-900 border border-slate-200'}`}
                      >
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                        </span>
                        <span>Ver {Math.min(remainingCount, 5)} eventos más...</span>
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
                      </button>
                    </div>
                  )}
                  {remainingCount <= 0 && items.length > 5 && (
                    <div className="relative py-2 flex justify-center">
                      <div className={`absolute left-[18.5px] top-[-48px] bottom-[-24px] w-0 border-l-[1px] border-solid ${isDarkMode ? 'border-blue-500/10' : 'border-blue-600/10'} pointer-events-none z-0`}></div>
                      <button
                        onClick={() => {
                          setChronologyLimit(5);
                          chronologyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }}
                        className={`relative z-10 ml-[46px] self-start px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all shadow-sm flex items-center gap-2 
                          ${isDarkMode ? 'bg-slate-900/60 hover:bg-slate-900 text-blue-400/50 border border-blue-900/20' : 'bg-slate-100/50 hover:bg-slate-200/50 text-slate-700/50 border border-slate-300/50'}`}
                      >
                        <span>Contraer historial</span>
                        <svg className="w-3 h-3 rotate-180" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
                      </button>
                    </div>
                  )}
                </div>
              );
            }

            return items;
          })()}
        </div>
      )}
    </div>
  );
};

export default EmergencyChronologySection;
