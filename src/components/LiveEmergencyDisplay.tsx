import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Emergency } from '../types';
import EmergencyDetailsModal from './EmergencyDetailsModal';
import EmergencyMap from './EmergencyMap';
import { useTheme } from '../contexts/ThemeContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useUser } from '../contexts/UserContext';
import { useEmergencyStore } from '../stores/useEmergencyStore';
import { useWebSocketSync } from '../hooks/useWebSocketSync';
import { webSocketService } from '../services/WebSocketService';
import { notificationService } from '../services/NotificationService';
import { parseDate } from '../utils/dateUtils';
import OperatorActionsPanel from './OperatorActionsPanel';

interface LiveEmergencyDisplayProps {
  className?: string;
  onViewHistory?: (status?: string) => void;
  onEmergenciesUpdate?: (emergencies: Emergency[]) => void;
}

// --- Sub-componentes Memoizados para Optimización ---

interface StatusCardsProps {
  stats: { total: number; active: number; attending: number; pending_confirmation: number; resolved: number; cancelled: number };
  statusFilter: string | null;
  setStatusFilter: (filter: string | null) => void;
  isDarkMode: boolean;
  isModalOpen: boolean;
  onFilterChange: () => void;
}

const StatusCards = React.memo(({ stats, statusFilter, setStatusFilter, isDarkMode, isModalOpen, onFilterChange }: StatusCardsProps) => {
  const cards = [
    { id: 'total', label: 'TOTAL', value: stats.total, color: 'slate', icon: '📊' },
    { id: 'active', label: 'ACTIVAS', value: stats.active, color: 'rose', icon: '🚨' },
    { id: 'attending', label: 'GESTIÓN', value: stats.attending, color: 'amber', icon: '⚡' },
    { id: 'pending_confirmation', label: 'ESPERA', value: stats.pending_confirmation, color: 'cyan', icon: '⏳' },
    { id: 'resolved', label: 'RESUELTAS', value: stats.resolved, color: 'emerald', icon: '✅' },
    { id: 'cancelled', label: 'ANULADAS', value: stats.cancelled, color: 'slate', icon: '❌' },
  ];

  if (isModalOpen) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 w-full mb-4">
      {cards.map((stat) => (
        <div
          key={stat.id}
          className={`backdrop-blur-xl rounded-2xl p-3 border transition-all duration-300 cursor-pointer group relative overflow-hidden ${
            statusFilter === stat.id || (stat.id === 'total' && !statusFilter)
              ? (isDarkMode ? 'bg-white/10 border-white/30 ring-1 ring-white/10' : 'bg-white/40 border-slate-300')
              : (isDarkMode ? 'bg-black/20 border-white/5 hover:border-white/10' : 'bg-white/10 border-white/40 hover:bg-white/20')
          }`}
          onClick={() => {
            if (stat.id === 'total') {
              setStatusFilter(null);
            } else {
              setStatusFilter(statusFilter === stat.id ? null : stat.id);
            }
            onFilterChange();
          }}
        >
          <div className="flex flex-col gap-1">
            <div className="flex items-center text-[8px] font-black tracking-widest opacity-60">
              <span className={isDarkMode ? 'text-white' : 'text-slate-900'}>{stat.label}</span>
            </div>
            <p className={`text-xl font-mono font-black leading-none tracking-tighter ${
              stat.color === 'rose' ? 'text-rose-500 drop-shadow-[0_0_8px_rgba(244,63,94,0.3)]' :
              stat.color === 'amber' ? 'text-amber-500 drop-shadow-[0_0_8px_rgba(245,158,11,0.3)]' :
              stat.color === 'cyan' ? 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.3)]' :
              stat.color === 'emerald' ? 'text-emerald-500 drop-shadow-[0_0_8px_rgba(16,185,129,0.3)]' :
              (isDarkMode ? 'text-white' : 'text-slate-900')
            }`}>
              {stat.value}
            </p>
          </div>
          {/* Subtle inner glow for active filter */}
          {(statusFilter === stat.id || (stat.id === 'total' && !statusFilter)) && (
            <div className={`absolute inset-0 pointer-events-none rounded-2xl ring-1 ring-inset ${
              stat.color === 'rose' ? 'ring-rose-500/20' :
              stat.color === 'amber' ? 'ring-amber-500/20' :
              stat.color === 'cyan' ? 'ring-cyan-400/20' :
              stat.color === 'emerald' ? 'ring-emerald-500/20' :
              'ring-white/10'
            }`} />
          )}
        </div>
      ))}
    </div>
  );
});

interface TacticalOverlayProps {
  emergency: Emergency;
  isDarkMode: boolean;
  isMapInteracting: boolean;
  isActionsExpanded: boolean;
  isDetailsCollapsed: boolean;
}

const TacticalOverlay = React.memo(({ emergency, isDarkMode, isMapInteracting, isActionsExpanded, isDetailsCollapsed }: TacticalOverlayProps) => {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const fullContent = `
DETALLE DE EMERGENCIA
ID: #${emergency.id.split('_').slice(1).join('_') || emergency.id}
CIUDAD: ${emergency.location?.address?.city || 'Asunción'}
REF. EXACTA: ${emergency.location?.address?.referencePoint || emergency.location?.address?.full || 'N/A'}
BARRIO/ZONA: ${emergency.location?.address?.neighborhood || emergency.userProfile?.neighborhood || 'N/A'}
COORDENADAS: ${emergency.location?.latitude.toFixed(6)}, ${emergency.location?.longitude.toFixed(6)}
${emergency.userProfile?.email ? `CONTACTO: ${emergency.userProfile.email}` : ''}
`.trim();

  return (
    <div 
      className={`absolute z-[1000] pointer-events-none transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${isDarkMode ? 'text-white' : 'text-slate-950'} animate-fade-in select-none ${isMapInteracting ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}
      style={{ 
        top: '20px',
        left: isDetailsCollapsed ? '60px' : '20px',
        textAlign: 'left'
      }}
    >
      <div className={`flex flex-col gap-3 font-mono tracking-tight transition-all duration-1000 ${isDetailsCollapsed ? 'p-6 scale-110' : 'p-4 scale-100'} rounded-[1.5rem] border items-start group/overlay ${isDarkMode ? 'bg-black/40 border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.2)]' : 'bg-white/60 border-slate-200 shadow-[10px_10px_40px_rgba(0,0,0,0.05)]'}`}>
        <div className="w-full flex justify-between items-start mb-1">
          <div className="group text-left">
            <p className="text-[8px] font-black uppercase tracking-[0.4em] mb-0.5 opacity-60">
              Jurisdicción / Ciudad
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider">{emergency.location?.address?.city || 'Asunción'}</p>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); copyToClipboard(fullContent); }}
            className={`p-2 rounded-xl transition-all pointer-events-auto opacity-0 group-hover/overlay:opacity-100 ${isDarkMode ? 'hover:bg-white/10 bg-white/5 text-white/80' : 'hover:bg-black/5 bg-black/5 text-slate-700'}`}
            title="Copiar Todo el Reporte"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
          </button>
        </div>
        <div className="flex gap-8">
          <div className="max-w-[300px] group text-left">
            <p className="text-[8px] font-black uppercase tracking-[0.4em] mb-1 opacity-60 flex items-center gap-2">
              Ref. Exacta
            </p>
            <p className="text-[11px] font-bold leading-tight uppercase tracking-tight truncate">
              {emergency.location?.address?.referencePoint || emergency.location?.address?.full || 'Identificando...'}
            </p>
          </div>
          {emergency.userProfile?.email && (
            <div className="group text-left">
              <p className="text-[8px] font-black uppercase tracking-[0.4em] mb-0.5 opacity-60 flex items-center gap-2">
                Contacto
              </p>
              <p className="text-[10px] font-bold tracking-wider break-all">{emergency.userProfile.email}</p>
            </div>
          )}
        </div>
        <div className="group text-left">
          <p className="text-[8px] font-black uppercase tracking-[0.4em] mb-0.5 opacity-60 flex items-center gap-2">
            Barrio / Zona
          </p>
          <p className="text-[10px] font-bold uppercase tracking-wider">{emergency.location?.address?.neighborhood || emergency.userProfile?.neighborhood || 'Zona Operativa'}</p>
        </div>
        <div className={`space-y-3 pt-3 border-t w-full ${isDarkMode ? 'border-white/5' : 'border-black/5'}`}>
          <div className="flex gap-8 group">
            <div className="text-left">
              <p className="text-[8px] font-black uppercase tracking-[0.4em] mb-0.5 opacity-60">Latitud</p>
              <p className="text-[10px] font-mono font-bold tracking-widest">{emergency.location?.latitude.toFixed(6)}</p>
            </div>
            <div className="text-left">
              <p className="text-[8px] font-black uppercase tracking-[0.4em] mb-0.5 opacity-60">Longitud</p>
              <p className="text-[10px] font-mono font-bold tracking-widest">{emergency.location?.longitude.toFixed(6)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

interface LiveFeedItemProps {
  emergency: Emergency;
  isDarkMode: boolean;
  getStatusIcon: (status: string) => JSX.Element;
  handleViewDetails: (emergency: Emergency) => void;
  handleOpenActions: (emergency: Emergency) => void;
}

const LiveFeedItem = React.memo(({
  emergency, isDarkMode, getStatusIcon, handleViewDetails, handleOpenActions
}: LiveFeedItemProps) => {
  // Helper to calculate time ago
  const getTimeAgo = (dateStr?: string) => {
    if (!dateStr) return 'Reciente';
    const date = parseDate(dateStr);
    const now = new Date();
    const diff = Math.floor((now.getTime() - date.getTime()) / 60000);
    if (diff < 1) return 'Ahora';
    if (diff < 60) return `Hace ${diff}m`;
    return `Hace ${Math.floor(diff / 60)}h`;
  };

  return (
    <div
      onClick={() => handleViewDetails(emergency)}
      className={`group flex flex-col backdrop-blur-md border rounded-[1.2rem] p-3 transition-all duration-500 w-full relative overflow-hidden cursor-pointer ${
        isDarkMode
          ? 'bg-white/[0.02] border-white/5 hover:bg-white/[0.05] hover:border-white/20'
          : 'bg-white/40 border-white/60 hover:bg-white/80 hover:shadow-xl'
      } ${emergency.status === 'active' ? 'ring-1 ring-red-500/20' : ''}`}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${isDarkMode ? 'bg-black/40 border-white/5' : 'bg-white/80 border-slate-200 shadow-sm'}`}>
            {getStatusIcon(emergency.status)}
          </span>
          <div className="min-w-0 truncate">
            <h4 className={`font-mono font-black text-xs tracking-tighter ${isDarkMode ? 'text-white/90' : 'text-slate-900'}`}>
              #{emergency.id.split('_').slice(1).join('_') || emergency.id.substring(0, 6)}
            </h4>
            <div className="flex items-center gap-1.5 opacity-60">
              <span className="text-[9px] uppercase font-bold tracking-tight">
                {getTimeAgo(emergency.activatedAt || emergency.updatedAt || emergency.timestamp)}
              </span>
              <span className="text-[9px]">•</span>
              <span className="text-[9px] font-mono">{emergency.status.toUpperCase()}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-1 mb-2">
        <p className={`text-[11px] font-bold leading-none truncate ${isDarkMode ? 'text-white/80' : 'text-slate-800'}`}>
          {emergency.userProfile?.firstName && emergency.userProfile?.lastName
            ? `${emergency.userProfile.firstName} ${emergency.userProfile.lastName}`
            : emergency.userProfile?.fullName || emergency.userProfile?.name || 'Usuario Invitado'
          }
        </p>
        <p className={`text-[10px] truncate opacity-50 flex items-center gap-1`}>
          <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
          {emergency.location?.address?.neighborhood || emergency.location?.address?.city || 'Buscando...'}
        </p>
      </div>

      <div className="flex gap-2 relative z-10">
        <button
          onClick={(e) => { e.stopPropagation(); handleViewDetails(emergency); }}
          className={`flex-1 py-1.5 rounded-lg text-[9px] font-black transition-all border uppercase tracking-wider ${
            isDarkMode ? 'bg-white/5 border-white/10 text-white/60 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-900'
          }`}
        >
          Detalles
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); handleOpenActions(emergency); }}
          className={`flex-1 py-1.5 rounded-lg text-[9px] font-black transition-all uppercase tracking-wider ${
            emergency.status === 'active' ? 'bg-red-500/80 hover:bg-red-600' : (isDarkMode ? 'bg-blue-500/80' : 'bg-slate-900')
          } text-white`}
        >
          Gestionar
        </button>
      </div>
    </div>
  );
});

interface LiveFeedPanelProps {
  emergencies: Emergency[];
  isDarkMode: boolean;
  isPanelExpanded: boolean;
  setIsPanelExpanded: (expanded: boolean) => void;
  isModalOpen: boolean;
  handleViewDetails: (emergency: Emergency) => void;
  handleOpenActions: (emergency: Emergency) => void;
  getStatusIcon: (status: string) => JSX.Element;
}

const LiveFeedPanel = React.memo(({ 
  emergencies, isDarkMode, isPanelExpanded, setIsPanelExpanded, isModalOpen, 
  handleViewDetails, handleOpenActions, getStatusIcon, statusFilter, stats, setStatusFilter, onFilterChange
}: LiveFeedPanelProps & { statusFilter: string | null; stats: any; setStatusFilter: any; onFilterChange: any }) => {
  
  const displayEmergencies = statusFilter 
    ? emergencies.filter(e => e.status === statusFilter)
    : emergencies.filter(e => e.status === 'active' || e.status === 'attending' || e.status === 'pending_confirmation');

  if (isModalOpen) return null;

  return (
    <div 
      className={`absolute left-4 top-24 bottom-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] z-[1000] flex pointer-events-none ${
        isPanelExpanded ? 'w-[340px]' : 'w-12'
      }`}
    >
      <div 
        className={`w-full h-full backdrop-blur-[60px] border rounded-[2.5rem] shadow-[0_30px_100px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden pointer-events-auto transition-all duration-500 ${
          isDarkMode 
            ? 'bg-white/[0.02] border-white/10 shadow-black/80' 
            : 'bg-white/[0.05] border-white/60 shadow-slate-300/60'
        } ${!isPanelExpanded ? 'opacity-0 -translate-x-20 pointer-events-none' : 'opacity-100 translate-x-0'}`}
      >
        <div className={`p-6 pb-2 shrink-0 border-b ${isDarkMode ? 'border-white/5 bg-white/[0.02]' : 'border-black/5 bg-black/[0.01]'}`}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className={`w-2.5 h-2.5 rounded-full animate-ping absolute inset-0 ${isDarkMode ? 'bg-blue-400' : 'bg-blue-600'}`}></div>
                <div className={`w-2.5 h-2.5 rounded-full relative ${isDarkMode ? 'bg-blue-400' : 'bg-blue-600'}`}></div>
              </div>
              <span className={`font-black text-[11px] uppercase tracking-[0.3em] ${isDarkMode ? 'text-blue-400/90' : 'text-blue-600'}`}>Tactical Feed</span>
            </div>
            <button 
              onClick={() => setIsPanelExpanded(false)}
              className="p-1 opacity-40 hover:opacity-100 transition-opacity"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-hide">
          {displayEmergencies.length === 0 ? (
            <div className="text-center py-12 px-6 flex flex-col items-center opacity-40">
              <div className="text-4xl mb-3">🛡️</div>
              <h3 className="text-xs font-black uppercase tracking-widest mb-1">Sin Novedad</h3>
              <p className="text-[10px] leading-relaxed">El sector está actualmente despejado de alertas operativas.</p>
            </div>
          ) : (
            displayEmergencies.map((emergency) => (
              <LiveFeedItem
                key={emergency.id}
                emergency={emergency}
                isDarkMode={isDarkMode}
                getStatusIcon={getStatusIcon}
                handleViewDetails={handleViewDetails}
                handleOpenActions={handleOpenActions}
              />
            ))
          )}
        </div>
      </div>

      {/* Botón flotante eliminado, ahora controlado desde Sidebar.tsx */}
    </div>
  );
});

const LiveEmergencyDisplay: React.FC<LiveEmergencyDisplayProps> = ({ className = '', onViewHistory, onEmergenciesUpdate }) => {
  const { isDarkMode } = useTheme();
  const {
    addToast, focusedEmergencyId: contextFocusedId, focusTrigger, setFocusedEmergencyId: setContextFocusedId,
    setIsQuietMode, isDetailsCollapsed, setIsDetailsCollapsed, isSoundEnabled, setIsSoundEnabled
  } = useNotifications();
  const { currentUser } = useUser();
  const emergencies = useEmergencyStore(state => state.activeEmergencies);
  const globalFocusedId = useEmergencyStore(state => state.focusedEmergencyId);
  const setGlobalFocusedEmergencyId = useEmergencyStore(state => state.setFocusedEmergencyId);
  const stats = useEmergencyStore(state => state.stats);

  const { isConnected, newEmergencyCount, setNewEmergencyCount } = useWebSocketSync(onEmergenciesUpdate);

  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const selectedEmergency = emergencies.find((e: Emergency) => e.id === globalFocusedId) || null;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const isPanelExpanded = useEmergencyStore(state => state.isTacticalFeedExpanded);
  const setIsPanelExpanded = useEmergencyStore(state => state.setIsTacticalFeedExpanded);
  const [isActionsExpanded, setIsActionsExpanded] = useState(false);
  // isDetailsCollapsed is now managed by NotificationContext
  const [localFocusTrigger, setLocalFocusTrigger] = useState(0);
  const [scrollTrigger, setScrollTrigger] = useState(0);
  const [isMapInteracting, setIsMapInteracting] = useState(false);

  // Sincronización de enfoque hacia una emergencia específica (Foco Externo desde Notificaciones)
  useEffect(() => {
    if (contextFocusedId) {
      setGlobalFocusedEmergencyId(contextFocusedId);
      setLocalFocusTrigger(prev => prev + 1);
      
      const clearTimer = setTimeout(() => {
        setContextFocusedId(null);
      }, 1000);
      return () => clearTimeout(clearTimer);
    }
  }, [contextFocusedId, setGlobalFocusedEmergencyId, setContextFocusedId]);

  // Efecto para auto-cierre de emergencias en pending_confirmation
  useEffect(() => {
    const checkPendingEmergencies = () => {
      const now = new Date().getTime();
      const expirationTime = 20 * 60 * 1000; // 20 minutos

      emergencies.forEach((emergency: Emergency) => {
        if (emergency.status === 'pending_confirmation' && emergency.updatedAt) {
          const updatedAt = parseDate(emergency.updatedAt).getTime();
          if (now - updatedAt > expirationTime) {
            console.log(`⏳ Auto-cerrando emergencia ${emergency.id} por inactividad del usuario.`);
            handleEmergencyAction('resolve', { 
              emergencyId: emergency.id, 
              notes: 'Cierre automático: Sin respuesta del usuario tras 20 minutos de espera.' 
            });
          }
        }
      });
    };

    const intervalId = setInterval(checkPendingEmergencies, 60000); // Revisar cada minuto
    return () => clearInterval(intervalId);
  }, [emergencies]);

  useEffect(() => {
    if (onEmergenciesUpdate) {
      onEmergenciesUpdate(emergencies);
    }
  }, [emergencies, onEmergenciesUpdate]);

  const handleViewDetails = useCallback((emergency: Emergency) => {
    setGlobalFocusedEmergencyId(emergency.id);
    setIsModalOpen(true);
    setIsQuietMode(true);
    setIsPanelExpanded(false);
    
    
    // Auto-colapsar gestión si ya está abierta al hacer clic en el mapa/puntos
    if (isActionsExpanded) {
      setIsActionsExpanded(false);
    }

    setLocalFocusTrigger(prev => prev + 1);
  }, [setGlobalFocusedEmergencyId, setIsQuietMode, setIsActionsExpanded, isActionsExpanded]);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setGlobalFocusedEmergencyId(null);
    setIsQuietMode(false);
    setIsDetailsCollapsed(false); // Reset collapse state when closing
  }, [setIsQuietMode]);

  const handleOpenActions = useCallback((emergency: Emergency) => {
    setGlobalFocusedEmergencyId(emergency.id);
    setIsModalOpen(true);
    setIsQuietMode(true);
  }, [setIsQuietMode]);

  const handleEmergencyAction = async (action: string, data: { emergencyId: string; notes?: string; status?: string; message?: string }) => {
    try {
      const payload = {
        type: action === 'attend' ? 'emergency_attend' : 
              action === 'resolve' ? 'emergency_resolve' : 
              action === 'resolve_pending' ? 'emergency_resolve_pending' : 
              action === 'cancel' ? 'emergency_cancel' : 
              action === 'comment' ? 'emergency_comment' : action,
        emergencyId: data.emergencyId,
        operator: currentUser?.username || 'Sistema',
        notes: (action === 'dashboard_response' && data.message) 
          ? `RESPUESTA RÁPIDA: ${data.message}` 
          : (data.notes || ''),
        status: data.status,
        message: data.message,
        text: (action === 'dashboard_response' && data.message) 
          ? `RESPUESTA RÁPIDA: ${data.message}` 
          : (data.notes || ''),
        timestamp: new Date().toISOString()
      };

      webSocketService.sendMessage(payload);

      const actionLabels: Record<string, string> = { 
        'attend': 'Atendiendo', 
        'resolve': 'Resuelto', 
        'resolve_pending': 'Cierre Solicitado',
        'cancel': 'Cancelado', 
        'dashboard_response': 'Mensaje Enviado',
        'emergency_force_resolve': 'Cierre Forzado',
        'emergency_force_cancel': 'Anulación Forzada',
        'emergency_reject_finalization': 'Re-atención Iniciada'
      };
      
      const statusLabels: Record<string, string> = { 
        'attend': 'EN PROCESO', 
        'resolve': 'FINALIZADO', 
        'resolve_pending': 'ESPERANDO USUARIO',
        'cancel': 'ANULADO', 
        'dashboard_response': data.status || 'INFORMADO',
        'emergency_force_resolve': 'FINALIZADO (FORZADO)',
        'emergency_force_cancel': 'ANULADO (FORZADO)',
        'emergency_reject_finalization': 'RE-ATENDIENDO'
      };
      
      const types: Record<string, 'success' | 'attending' | 'error' | 'info' | 'resolved' | 'cancelled'> = { 
        'attend': 'attending', 
        'resolve': 'success', 
        'resolve_pending': 'info', 
        'cancel': 'info', 
        'dashboard_response': 'success',
        'emergency_force_resolve': 'success',
        'emergency_force_cancel': 'info',
        'emergency_reject_finalization': 'attending'
      };

      const emergencyObj = emergencies.find((e: Emergency) => e.id === data.emergencyId);

      addToast({
        type: types[action] || 'info',
        title: `#${data.emergencyId.split('_').slice(1).join('_') || data.emergencyId.substring(0, 6)}`,
        message: `ACCIÓN: ${actionLabels[action] || action.toUpperCase()} | ESTADO: ${statusLabels[action] || 'ACTUALIZADO'}`,
        emergency: emergencyObj
      });

    } catch (error) {
      console.error('Error ejecutando acción:', error);
      addToast({
        type: 'error',
        title: 'ERROR DE SISTEMA',
        message: 'No se pudo procesar la acción de emergencia. Por favor, intente de nuevo.'
      });
    }
  };

  const handleViewAllNewEmergencies = () => {
    if (newEmergencyCount > 0) {
      const activeEmergency = emergencies.find((e: Emergency) => e.status === 'active' || e.status === 'attending');
      if (activeEmergency) {
        handleViewDetails(activeEmergency);
        setNewEmergencyCount(0);
      }
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />;
      case 'attending': return <span className="w-2 h-2 rounded-full bg-orange-500" />;
      case 'pending_confirmation': return <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />;
      case 'resolved': return <span className="w-2 h-2 rounded-full bg-green-500" />;
      case 'cancelled': return <span className="w-2 h-2 rounded-full bg-slate-500" />;
      default: return <span className="w-2 h-2 rounded-full bg-slate-400" />;
    }
  };

  return (
    <div className={`relative flex flex-col w-full h-full overflow-hidden ${className}`}>
      <div className="absolute inset-0 transition-all duration-1000">
        <EmergencyMap
          emergencies={isModalOpen && selectedEmergency
            ? [selectedEmergency]
            : (statusFilter ? emergencies.filter((e: Emergency) => e.status === statusFilter) : emergencies)}
          height="100%"
          onEmergencySelect={handleViewDetails}
          onManageEmergency={handleOpenActions}
          focusEmergencyId={isModalOpen && selectedEmergency ? selectedEmergency.id : (contextFocusedId || null)}
          focusTrigger={localFocusTrigger}
          isTacticalMode={isModalOpen}
          onInteractionChange={setIsMapInteracting}
        />
        
        {/* Gradiente y vignette movidos al componente EmergencyMap para mejor layering */}
      </div>

      {isModalOpen && selectedEmergency && (
          <TacticalOverlay 
            emergency={selectedEmergency} 
            isDarkMode={isDarkMode} 
            isMapInteracting={isMapInteracting}
            isActionsExpanded={isActionsExpanded}
            isDetailsCollapsed={isDetailsCollapsed}
          />
        )}

      <div className={`absolute inset-0 flex flex-col pointer-events-none pt-2 px-6 pb-0 overflow-hidden z-[500] ${isModalOpen ? 'hidden' : 'block'}`}>
        <div className="flex flex-col gap-4">
          <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between pointer-events-auto backdrop-blur-3xl p-2.5 sm:p-4 rounded-2xl sm:rounded-[2rem] border shadow-[0_10px_40px_rgba(0,0,0,0.15)] shrink-0 ${isDarkMode
            ? 'bg-white/[0.02] border-white/10'
            : 'bg-white/[0.05] border-white/60'
            }`}>
            <div className="flex flex-col">
              <h2 className={`text-[10px] font-black uppercase tracking-[0.4em] leading-tight ${isDarkMode ? 'text-white/80' : 'text-slate-900'}`}>Centro de Control Operativo</h2>
              <p className={`text-[9px] font-mono mt-1 opacity-40 uppercase tracking-widest ${isDarkMode ? 'text-white' : 'text-slate-500'}`}>Radar de emergencias activo</p>
            </div>
            <div className="flex items-center space-x-3 sm:space-x-4 mt-2 sm:mt-0 px-2">
              <div className="flex items-center gap-1.5 opacity-60">
                <div className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                <span className={`text-[9px] font-black uppercase tracking-widest ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {isConnected ? 'Sync' : 'Err'}
                </span>
              </div>

              <button
                onClick={() => setIsSoundEnabled(!isSoundEnabled)}
                className={`p-2 rounded-xl border transition-all duration-300 pointer-events-auto ${isDarkMode
                  ? 'bg-white/5 border-white/10 text-white/40 hover:text-white hover:bg-white/10'
                  : 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-800 hover:bg-slate-200'
                  } ${!isSoundEnabled ? 'opacity-30' : ''}`}
                title={isSoundEnabled ? 'Desactivar Alerta Sonora' : 'Activar Alerta Sonora'}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d={isSoundEnabled ? "M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M12 8V7l-3 3H6v4h3l3 3v-1" : "M5.586 15L4 13.414V10.586L5.586 9H8l3-3v12l-3-3H5.586z"} />
                </svg>
              </button>
            </div>
          </div>
          
          <div className="pointer-events-auto">
            <StatusCards
              stats={stats}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              isDarkMode={isDarkMode}
              isModalOpen={isModalOpen}
              onFilterChange={() => {
                setGlobalFocusedEmergencyId(null);
                setLocalFocusTrigger(prev => prev + 1);
              }}
            />
          </div>
        </div>

        <LiveFeedPanel
          emergencies={emergencies}
          isDarkMode={isDarkMode}
          isPanelExpanded={isPanelExpanded}
          setIsPanelExpanded={setIsPanelExpanded}
          isModalOpen={isModalOpen}
          handleViewDetails={handleViewDetails}
          handleOpenActions={handleOpenActions}
          getStatusIcon={getStatusIcon}
          statusFilter={statusFilter}
          stats={stats}
          setStatusFilter={setStatusFilter}
          onFilterChange={() => {
            setGlobalFocusedEmergencyId(null);
            setLocalFocusTrigger(prev => prev + 1);
          }}
        />
      </div>

      {!isConnected && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[600]">
          <button
            onClick={() => webSocketService.reconnect()}
            className="bg-red-500/20 hover:bg-red-500/30 backdrop-blur-md px-6 py-3 rounded-xl border border-red-500/30 transition-all duration-200 text-red-400 font-bold shadow-2xl hover:scale-105"
          >
            🔄 Reconectar Servidor
          </button>
        </div>
      )}

      <EmergencyDetailsModal
        emergency={selectedEmergency}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onAction={handleEmergencyAction}
        scrollTrigger={scrollTrigger}
        isCollapsed={isDetailsCollapsed}
        onToggleCollapse={setIsDetailsCollapsed}
        onRefocus={() => setLocalFocusTrigger(prev => prev + 1)}
        variant="live"
      />

      <OperatorActionsPanel
        emergency={selectedEmergency}
        isVisible={isModalOpen && selectedEmergency !== null}
        onAction={handleEmergencyAction}
        isExpanded={isActionsExpanded}
        setIsExpanded={setIsActionsExpanded}
        isDetailsCollapsed={isDetailsCollapsed}
      />
    </div>
  );
};

export default LiveEmergencyDisplay;
