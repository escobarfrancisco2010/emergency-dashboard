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
    { id: 'total', label: 'Total', value: stats.total, color: 'slate' },
    { id: 'active', label: 'Activas', value: stats.active, color: 'red' },
    { id: 'attending', label: 'Atendiendo', value: stats.attending, color: 'orange' },
    { id: 'pending_confirmation', label: 'Pendientes', value: stats.pending_confirmation, color: 'cyan' },
    { id: 'resolved', label: 'Resueltas', value: stats.resolved, color: 'green' },
    { id: 'cancelled', label: 'Canceladas', value: stats.cancelled, color: 'slate' }
  ];

  return (
    <div className={`grid grid-cols-3 sm:grid-cols-6 gap-1 sm:gap-3 pointer-events-auto shrink-0 mb-2 sm:mb-4 ${isModalOpen ? 'hidden' : 'block'}`}>
      {cards.map((stat) => (
        <div
          key={stat.id}
          className={`backdrop-blur-3xl rounded-xl sm:rounded-3xl p-1.5 sm:p-4 border transition-all duration-500 cursor-pointer group shadow-[0_8px_32px_rgba(0,0,0,0.05)] relative overflow-hidden ${isDarkMode
            ? (statusFilter === stat.id || (stat.id === 'total' && !statusFilter)
              ? 'bg-white/[0.15] border-white/40 ring-2 ring-white/20'
              : 'bg-white/[0.01] border-white/5 hover:bg-white/[0.05] hover:border-white/20')
            : (statusFilter === stat.id || (stat.id === 'total' && !statusFilter)
              ? 'bg-white/[0.25] border-white/80 ring-2 ring-slate-400/20'
              : 'bg-white/[0.05] border-white/40 hover:bg-white/[0.15]')
            } ${stat.color === 'red' ? 'hover:shadow-red-500/5' :
              stat.color === 'orange' ? 'hover:shadow-orange-500/5' :
                stat.color === 'cyan' ? 'hover:shadow-cyan-500/5' :
                  stat.color === 'green' ? 'hover:shadow-green-500/5' : ''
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
          <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
          <div className="text-center">
            <p className={`text-[8px] sm:text-xs font-medium mb-0 sm:mb-1 transition-colors ${isDarkMode ? 'text-slate-300' : 'text-slate-500'
              } ${stat.color === 'red' ? 'group-hover:text-red-500' :
                stat.color === 'orange' ? 'group-hover:text-orange-500' :
                  stat.color === 'cyan' ? 'group-hover:text-cyan-500' :
                    stat.color === 'green' ? 'group-hover:text-green-500' : 'group-hover:text-slate-900'
              }`}>
              {stat.label}
            </p>
            <p className={`text-sm sm:text-xl font-bold font-mono transition-transform group-hover:scale-105 ${stat.color === 'red' ? 'text-red-500' :
              stat.color === 'orange' ? 'text-orange-500' :
                stat.color === 'cyan' ? 'text-cyan-500' :
                  stat.color === 'green' ? 'text-green-500' :
                    (isDarkMode ? 'text-white' : 'text-slate-900')
              }`}>
              {stat.value}
            </p>
          </div>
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
ID: #${emergency.id.split('_')[1] || emergency.id}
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
  handleViewDetails, handleOpenActions, getStatusIcon 
}: LiveFeedPanelProps) => {
  const activeEmergencies = emergencies.filter(e => e.status === 'active' || e.status === 'attending');

  return (
    <div className={`mt-auto w-full backdrop-blur-md border border-b-0 rounded-t-[2rem] shadow-[0_-10px_40px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden pointer-events-auto relative ${isDarkMode
      ? 'bg-black/20 border-white/5'
      : 'bg-white/10 border-white/20'
      } ${isPanelExpanded ? 'max-h-[300px] sm:max-h-[110px]' : 'max-h-[60px] sm:max-h-[48px]'} ${isModalOpen ? 'hidden' : 'flex'}`}>

      <div
        onClick={() => setIsPanelExpanded(!isPanelExpanded)}
        className={`w-full px-6 py-2 flex flex-row items-center justify-between border-b relative overflow-hidden cursor-pointer transition-all duration-300 shrink-0 h-[60px] sm:h-[48px] ${isDarkMode
          ? 'text-white border-white/5 bg-white/[0.01] hover:bg-white/[0.03]'
          : 'text-slate-900 border-slate-200/10 bg-white/[0.01] hover:bg-white/[0.05]'
          }`}
      >
        {activeEmergencies.length > 0 && (
          <div className="absolute inset-0 bg-red-500/5 animate-pulse pointer-events-none"></div>
        )}

        <div className="flex items-center space-x-4 relative z-10 w-full lg:w-auto">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-ping"></div>
            <span className="font-black text-[10px] uppercase tracking-[0.2em]">Live Feed</span>
          </div>
          <span className="bg-red-500/10 text-red-500 py-1 px-3 rounded-lg text-[10px] font-black border border-red-500/10 whitespace-nowrap">
            {activeEmergencies.length} Alertas
          </span>
        </div>

        <div className="relative z-10 text-slate-400 hover:text-white transition-colors">
          <svg
            className={`w-6 h-6 transform transition-transform duration-300 ${isPanelExpanded ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          </svg>
        </div>
      </div>

      <div className="p-2 w-full overflow-y-auto custom-scrollbar">
        {activeEmergencies.length === 0 ? (
          <div className="text-center py-8 flex flex-col items-center justify-center">
            <div className="w-14 h-14 bg-green-500/10 rounded-full flex items-center justify-center mb-4 border border-green-500/20">
              <span className="text-2xl opacity-60">✅</span>
            </div>
            <h3 className={`text-base font-semibold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Sin emergencias activas</h3>
            <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-500'} text-sm`}>El sistema está funcionando normalmente.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeEmergencies.map((emergency) => (
              <div
                key={emergency.id}
                onClick={() => handleViewDetails(emergency)}
                className={`group flex flex-col lg:flex-row lg:items-center justify-between backdrop-blur-[2px] border rounded-xl p-2 transition-all duration-500 w-full relative overflow-hidden cursor-pointer ${isDarkMode
                  ? 'bg-white/[0.01] border-white/5 hover:bg-white/[0.03]'
                  : 'bg-white/[0.01] border-white/10 hover:bg-white/[0.04]'
                  }`}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>

                <div className="flex items-center space-x-3 lg:mb-0 w-full lg:w-auto min-w-0">
                  <span className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${isDarkMode ? 'bg-black/40 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                    {getStatusIcon(emergency.status)}
                  </span>
                  <div className="flex items-center space-x-2 min-w-0 truncate">
                    <h4 className={`font-bold text-sm shrink-0 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      #{emergency.id.split('_')[1] || emergency.id.substring(0, 6)}
                    </h4>
                    <span className={`${isDarkMode ? 'text-slate-600' : 'text-slate-300'}`}>|</span>
                    <p className={`text-xs truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-500'}`}>
                      <span className="font-medium">{emergency.userProfile?.name || 'Invitado'}</span>
                      <span className="mx-1 opacity-50">•</span>
                      <span>{emergency.location?.address?.city || emergency.userProfile?.city || 'Localizando...'}</span>
                      { (emergency.location?.address?.neighborhood || emergency.userProfile?.neighborhood) && (
                        <>
                          <span className="mx-1 opacity-30">•</span>
                          <span>{emergency.location?.address?.neighborhood || emergency.userProfile?.neighborhood}</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-2 w-full lg:w-auto justify-end relative z-10">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleViewDetails(emergency);
                    }}
                    className={`flex-1 lg:flex-none px-3 py-1.5 rounded-xl text-[10px] font-bold transition-all border ${isDarkMode
                      ? 'bg-white/5 hover:bg-white/10 text-white border-white/5'
                      : 'bg-slate-100/50 hover:bg-slate-200/50 text-slate-700 border-slate-300/30'
                      }`}
                  >
                    DETALLES
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenActions(emergency);
                    }}
                    className={`flex-1 lg:flex-none px-3 py-1 ${isDarkMode ? 'bg-blue-500/80 hover:bg-blue-600' : 'bg-slate-900 hover:bg-black'} text-white rounded-lg text-[10px] font-bold transition-all`}
                  >
                    GESTIONAR
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

const LiveEmergencyDisplay: React.FC<LiveEmergencyDisplayProps> = ({ className = '', onViewHistory, onEmergenciesUpdate }) => {
  const { isDarkMode } = useTheme();
  const {
    addToast, focusedEmergencyId: contextFocusedId, focusTrigger, setFocusedEmergencyId: setContextFocusedId,
    setIsQuietMode, isSoundEnabled, setIsSoundEnabled
  } = useNotifications();
  const { currentUser } = useUser();
  const {
    activeEmergencies: emergencies,
    setFocusedEmergencyId: setGlobalFocusedEmergencyId
  } = useEmergencyStore();

  const { isConnected, newEmergencyCount, setNewEmergencyCount } = useWebSocketSync(onEmergenciesUpdate);

  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPanelExpanded, setIsPanelExpanded] = useState(false);
  const [isActionsExpanded, setIsActionsExpanded] = useState(false);
  const [isDetailsCollapsed, setIsDetailsCollapsed] = useState(false);
  const [localFocusTrigger, setLocalFocusTrigger] = useState(0);
  const [scrollTrigger, setScrollTrigger] = useState(0);
  const [isMapInteracting, setIsMapInteracting] = useState(false);

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    attending: 0,
    pending_confirmation: 0,
    resolved: 0,
    cancelled: 0
  });

  // Sincronización de enfoque hacia una emergencia específica (Foco Externo)
  useEffect(() => {
    if (contextFocusedId && emergencies.length > 0) {
      const emergencyToFocus = emergencies.find((e: Emergency) => e.id === contextFocusedId);
      if (emergencyToFocus) {
        setSelectedEmergency(emergencyToFocus);
        setLocalFocusTrigger(prev => prev + 1);

        const clearTimer = setTimeout(() => {
          setContextFocusedId(null);
        }, 1000);
        return () => clearTimeout(clearTimer);
      }
    }
  }, [contextFocusedId, focusTrigger, emergencies, setContextFocusedId]);

  // Efecto para auto-cierre de emergencias en pending_confirmation
  useEffect(() => {
    const checkPendingEmergencies = () => {
      const now = new Date().getTime();
      const expirationTime = 20 * 60 * 1000; // 20 minutos

      emergencies.forEach((emergency: Emergency) => {
        if (emergency.status === 'pending_confirmation' && emergency.updatedAt) {
          const updatedAt = new Date(emergency.updatedAt).getTime();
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

  // Sincronizar selectedEmergency con los datos más recientes del store (actualización en tiempo real)
  useEffect(() => {
    if (selectedEmergency) {
      const latest = emergencies.find((e: Emergency) => e.id === selectedEmergency.id);
      if (latest && JSON.stringify(latest) !== JSON.stringify(selectedEmergency)) {
        setSelectedEmergency(latest);
      }
    }
  }, [emergencies, selectedEmergency]);

  const updateStats = useCallback((emergencyList: Emergency[]) => {
    setStats({
      total: emergencyList.length,
      active: emergencyList.filter(e => e.status === 'active').length,
      attending: emergencyList.filter(e => e.status === 'attending').length,
      pending_confirmation: emergencyList.filter(e => e.status === 'pending_confirmation').length,
      resolved: emergencyList.filter(e => e.status === 'resolved').length,
      cancelled: emergencyList.filter(e => e.status === 'cancelled').length
    });
  }, []);

  useEffect(() => {
    updateStats(emergencies);
    if (onEmergenciesUpdate) {
      onEmergenciesUpdate(emergencies);
    }
  }, [emergencies, onEmergenciesUpdate, updateStats]);

  const handleViewDetails = useCallback((emergency: Emergency) => {
    setSelectedEmergency(emergency);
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
    setSelectedEmergency(null);
    setIsQuietMode(false);
    setIsDetailsCollapsed(false); // Reset collapse state when closing
  }, [setIsQuietMode]);

  const handleOpenActions = useCallback((emergency: Emergency) => {
    setSelectedEmergency(emergency);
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
        'resolve_pending': 'Cierre Solicitado', // Nuevo label
        'cancel': 'Cancelado', 
        'dashboard_response': 'Mensaje Enviado' 
      };
      
      const statusLabels: Record<string, string> = { 
        'attend': 'EN PROCESO', 
        'resolve': 'FINALIZADO', 
        'resolve_pending': 'ESPERANDO USUARIO', // Nuevo label
        'cancel': 'ANULADO', 
        'dashboard_response': data.status || 'INFORMADO' 
      };
      
      const types: Record<string, 'success' | 'attending' | 'error' | 'info' | 'resolved' | 'cancelled'> = { 
        'attend': 'attending', 
        'resolve': 'success', 
        'resolve_pending': 'info', 
        'cancel': 'info', 
        'dashboard_response': 'success' 
      };

      const emergencyObj = emergencies.find((e: Emergency) => e.id === data.emergencyId);

      addToast({
        type: types[action] || 'info',
        title: `#${data.emergencyId.split('_')[1] || data.emergencyId.substring(0, 6)}`,
        message: `ACCIÓN: ${actionLabels[action] || action.toUpperCase()} | ESTADO: ${statusLabels[action] || 'ACTUALIZADO'}`,
        emergency: emergencyObj
      });

    } catch (error) {
      console.error('Error ejecutando acción:', error);
      notificationService.showError('Error al procesar la acción de emergencia');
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
        
        <div className={`absolute inset-0 pointer-events-none z-[452] transition-all duration-1000 ${isModalOpen
          ? (isDarkMode 
              ? 'bg-[radial-gradient(circle_at_30%_50%,transparent_0%,rgba(0,0,0,0.5)_35%,rgba(0,0,0,0.9)_75%,rgba(0,0,0,1)_100%)]'
              : 'bg-[radial-gradient(circle_at_30%_50%,transparent_0%,rgba(0,0,0,0.05)_35%,rgba(0,0,0,0.2)_75%,rgba(0,0,0,0.4)_100%)]')
          : (isDarkMode 
              ? 'bg-[radial-gradient(circle_at_center,transparent_10%,rgba(0,0,0,0.5)_65%,rgba(0,0,0,0.85)_100%)]' 
              : 'bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.1)_75%,rgba(0,0,0,0.25)_100%)]')
          }`}></div>

        {isModalOpen && (
          <div className="absolute inset-0 pointer-events-none z-[453] overflow-hidden mask-spotlight">
            <div className={`absolute -top-[10%] -left-[10%] w-[50%] h-[50%] ${isDarkMode ? 'bg-[radial-gradient(circle_at_center,rgba(30,58,138,0.2)_0%,transparent_80%)]' : 'bg-[radial-gradient(circle_at_center,rgba(59,130,246,0.1)_0%,transparent_80%)]'} blur-[120px]`}></div>
            <div className={`absolute -bottom-[5%] -right-[5%] w-[60%] h-[60%] ${isDarkMode ? 'bg-[radial-gradient(circle_at_center,rgba(0,0,0,1)_0%,transparent_90%)]' : 'bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.8)_0%,transparent_90%)]'} blur-[100px]`}></div>
            <div className={`absolute inset-0 backdrop-blur-[8px] ${isDarkMode ? 'opacity-60' : 'opacity-30'}`}></div>
          </div>
        )}

        {isDarkMode && !isModalOpen && (
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-slate-950/80 pointer-events-none z-[450]"></div>
        )}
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

      <div className={`absolute inset-0 flex flex-col pointer-events-none pt-4 px-4 pb-0 overflow-hidden z-[500] ${isModalOpen ? 'hidden' : 'block'}`}>
        <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between mb-2 sm:mb-4 pointer-events-auto backdrop-blur-3xl p-2.5 sm:p-4 rounded-2xl sm:rounded-[2rem] border shadow-[0_10px_40px_rgba(0,0,0,0.15)] shrink-0 ${isDarkMode
          ? 'bg-white/[0.02] border-white/10'
          : 'bg-white/[0.05] border-white/60'
          }`}>
          <div className="flex flex-col">
            <h2 className={`text-xs font-black uppercase tracking-[0.3em] leading-tight ${isDarkMode ? 'text-white/90' : 'text-slate-900'}`}>Centro de Control Operativo</h2>
            <p className={`text-[10px] font-mono mt-0.5 ${isDarkMode ? 'text-blue-400/60' : 'text-slate-500'}`}>RADAR DE EMERGENCIAS ACTIVO</p>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-3 mt-2 sm:mt-0">
            {newEmergencyCount > 0 && (
              <button
                onClick={handleViewAllNewEmergencies}
                className="bg-red-500 hover:bg-red-600 text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg font-semibold animate-pulse flex items-center space-x-2 text-[10px] sm:text-xs"
              >
                <span>🚨</span>
                <span>Ver {newEmergencyCount}</span>
              </button>
            )}

            <div className={`w-2 h-2 sm:w-3 sm:h-3 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
            <span className={`text-[10px] sm:text-sm font-medium ${isConnected ? 'text-green-400' : 'text-red-400'}`}>
              {isConnected ? 'Conectado' : 'Desconectado'}
            </span>

            <button
              onClick={() => setIsSoundEnabled(!isSoundEnabled)}
              className={`ml-2 p-2 rounded-xl border transition-all duration-300 pointer-events-auto ${isDarkMode
                ? 'bg-white/5 border-white/10 text-white/40 hover:text-white hover:bg-white/10'
                : 'bg-slate-100 border-slate-200 text-slate-400 hover:text-slate-800 hover:bg-slate-200'
                } ${!isSoundEnabled ? 'opacity-50' : ''}`}
              title={isSoundEnabled ? 'Desactivar Alerta Sonora' : 'Activar Alerta Sonora'}
            >
              {isSoundEnabled ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {!isModalOpen && (
          <StatusCards
            stats={stats}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            isDarkMode={isDarkMode}
            isModalOpen={isModalOpen}
            onFilterChange={() => {
              setSelectedEmergency(null);
              setLocalFocusTrigger(prev => prev + 1);
            }}
          />
        )}

        <div className="flex-1 min-h-[20px]"></div>

        <LiveFeedPanel
          emergencies={emergencies}
          isDarkMode={isDarkMode}
          isPanelExpanded={isPanelExpanded}
          setIsPanelExpanded={setIsPanelExpanded}
          isModalOpen={isModalOpen}
          handleViewDetails={handleViewDetails}
          handleOpenActions={handleOpenActions}
          getStatusIcon={getStatusIcon}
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
