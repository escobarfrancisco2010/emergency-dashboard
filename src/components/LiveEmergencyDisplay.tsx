/*  */import React, { useState, useEffect, useRef } from 'react';
import { webSocketService, Emergency } from '../services/WebSocketService';
import { notificationService } from '../services/NotificationService';
import EmergencyDetailsModal from './EmergencyDetailsModal';
import EmergencyActions from './EmergencyActions';
import EmergencyMap from './EmergencyMap';
import { useTheme } from '../contexts/ThemeContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useUser } from '../contexts/UserContext';

interface LiveEmergencyDisplayProps {
  className?: string;
  onViewHistory?: (status?: string) => void;
  onEmergenciesUpdate?: (emergencies: Emergency[]) => void;
}

const LiveEmergencyDisplay: React.FC<LiveEmergencyDisplayProps> = ({ className = '', onViewHistory, onEmergenciesUpdate }) => {
  const { isDarkMode } = useTheme();
  const {
    addToast, focusedEmergencyId, focusTrigger, setFocusedEmergencyId,
    setNotificationsHistory, setIsQuietMode,
    isSoundEnabled, setIsSoundEnabled
  } = useNotifications();
  const { currentUser } = useUser();
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string | null>(null); // Added statusFilter state
  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newEmergencyCount, setNewEmergencyCount] = useState(0);
  const [isPanelExpanded, setIsPanelExpanded] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(true);
  const [localFocusTrigger, setLocalFocusTrigger] = useState(0);
  const [isMapInteracting, setIsMapInteracting] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    attending: 0,
    resolved: 0,
    cancelled: 0
  });

  useEffect(() => {
    // Verificar estado inicial de la conexión
    setIsConnected(webSocketService.isConnected());

    // Si ya está conectado, solicitar datos iniciales
    if (webSocketService.isConnected()) {
      console.log('🔄 Conexión ya establecida, solicitando datos iniciales...');
      // Dar un pequeño delay para asegurar que el servidor esté listo
      setTimeout(() => {
        // Solución temporal: enviar mensaje directamente
        try {
          webSocketService.sendMessage({
            type: 'request_initial_data',
            timestamp: new Date().toISOString()
          });
        } catch (error) {
          console.log('⚠️ Error enviando solicitud inicial:', error);
        }
      }, 100);
    }

    // Escuchar eventos del WebSocket
    const handleConnected = () => {
      console.log('🔌 Evento connected recibido');
      setIsConnected(true);

      // Solicitar datos iniciales cuando se conecta
      setTimeout(() => {
        // Solución temporal: enviar mensaje directamente
        try {
          webSocketService.sendMessage({
            type: 'request_initial_data',
            timestamp: new Date().toISOString()
          });
        } catch (error) {
          console.log('⚠️ Error enviando solicitud en conexión:', error);
        }
      }, 100);
    };
    const handleDisconnected = () => {
      console.log('🔌 Evento disconnected recibido');
      setIsConnected(false);
    };

    const handleDashboardConnected = (data: any) => {
      if (data.activeEmergencies) {
        setEmergencies(data.activeEmergencies);
      }
      if (data.notifications) {
        setNotificationsHistory(data.notifications);
      }
    };

    const handleEmergencyActivated = (data: any) => {
      if (data.emergency) {
        setEmergencies(prev => [...prev, data.emergency]);

        // Incrementar contador de nuevas emergencias
        setNewEmergencyCount(prev => prev + 1);

        // Mostrar notificación
        notificationService.notifyNewEmergency(data.emergency);

        // Nuevo: Mostrar Toast estilo Waze con datos enriquecidos si vienen del server
        if (data.notification) {
          addToast(data.notification);
        } else {
          addToast({
            type: 'emergency',
            title: 'NUEVA ALERTA',
            message: `Emergencia activada en ${data.emergency.location?.address?.city || 'ubicación actual'}.`,
            emergency: data.emergency
          });
        }
      }
    };

    const handleEmergencyResolved = (data: any) => {
      if (data.emergency) {
        setEmergencies(prev =>
          prev.map(emergency =>
            emergency.id === data.emergency.id
              ? data.emergency
              : emergency
          )
        );

        // Propagar actualización de analíticas si viene en el mensaje
        if (data.analyticsUpdate && onEmergenciesUpdate) {
          (emergencies as any)._analyticsUpdate = data.analyticsUpdate;
          onEmergenciesUpdate([...emergencies]);
        }

        // Sincronizar modal de detalles si está abierto para esta emergencia
        if (selectedEmergency && selectedEmergency.id === data.emergency.id) {
          setSelectedEmergency(data.emergency);
        }
      }
    };

    const handleEmergencyCancelled = (data: any) => {
      if (data.emergency) {
        setEmergencies(prev =>
          prev.map(emergency =>
            emergency.id === data.emergency.id
              ? data.emergency
              : emergency
          )
        );

        if (data.analyticsUpdate && onEmergenciesUpdate) {
          (emergencies as any)._analyticsUpdate = data.analyticsUpdate;
          onEmergenciesUpdate([...emergencies]);
        }

        // Sincronizar modal
        if (selectedEmergency && selectedEmergency.id === data.emergency.id) {
          setSelectedEmergency(data.emergency);
        }

        // Mostrar notificación de cancelación si viene del server
        if (data.notification) {
          addToast(data.notification);
        }
      }
    };

    const handleNewNotification = (data: any) => {
      if (data.notification) {
        addToast(data.notification);
      }
    };

    const handleEmergencyAttended = (data: any) => {
      if (data.emergency) {
        setEmergencies(prev =>
          prev.map(emergency =>
            emergency.id === data.emergency.id
              ? data.emergency
              : emergency
          )
        );

        if (data.analyticsUpdate && onEmergenciesUpdate) {
          (emergencies as any)._analyticsUpdate = data.analyticsUpdate;
          onEmergenciesUpdate([...emergencies]);
        }

        if (selectedEmergency && selectedEmergency.id === data.emergency.id) {
          setSelectedEmergency(data.emergency);
        }

        // Mostrar notificación de gestión iniciada si viene del server
        if (data.notification) {
          addToast(data.notification);
        }
      }
    };

    const handleLocationUpdate = (data: any) => {
      if (data.emergency) {
        setEmergencies(prev =>
          prev.map(emergency =>
            emergency.id === data.emergency.id
              ? { ...emergency, location: data.emergency.location }
              : emergency
          )
        );

        // Sincronizar modal de detalles para ver movimiento en tiempo real
        if (selectedEmergency && selectedEmergency.id === data.emergency.id) {
          setSelectedEmergency(prev => prev ? { ...prev, location: data.emergency.location } : null);
        }
      }
    };

    const handleCommentAdded = (data: any) => {
      if (data.emergency) {
        setEmergencies(prev =>
          prev.map(emergency =>
            emergency.id === data.emergency.id
              ? data.emergency
              : emergency
          )
        );

        if (selectedEmergency && selectedEmergency.id === data.emergency.id) {
          setSelectedEmergency(data.emergency);
        }
      }
    };

    // Registrar listeners
    webSocketService.on('connected', handleConnected);
    webSocketService.on('disconnected', handleDisconnected);
    webSocketService.on('dashboard_connected', handleDashboardConnected);
    webSocketService.on('emergency_activated', handleEmergencyActivated);
    webSocketService.on('emergency_resolved', handleEmergencyResolved);
    webSocketService.on('emergency_cancelled', handleEmergencyCancelled);
    webSocketService.on('emergency_attended', handleEmergencyAttended);
    webSocketService.on('location_update', handleLocationUpdate);
    webSocketService.on('comment_added', handleCommentAdded);
    webSocketService.on('new_notification', handleNewNotification);

    // Cleanup
    return () => {
      webSocketService.off('connected', handleConnected);
      webSocketService.off('disconnected', handleDisconnected);
      webSocketService.off('dashboard_connected', handleDashboardConnected);
      webSocketService.off('emergency_activated', handleEmergencyActivated);
      webSocketService.off('emergency_resolved', handleEmergencyResolved);
      webSocketService.off('emergency_cancelled', handleEmergencyCancelled);
      webSocketService.off('emergency_attended', handleEmergencyAttended);
      webSocketService.off('location_update', handleLocationUpdate);
      webSocketService.off('comment_added', handleCommentAdded);
      webSocketService.off('new_notification', handleNewNotification);
    };
  }, []); // [] para que solo se ejecute una vez al montar

  // Sincronización de enfoque hacia una emergencia específica (Foco Externo)
  useEffect(() => {
    if (focusedEmergencyId && emergencies.length > 0) {
      const emergencyToFocus = emergencies.find(e => e.id === focusedEmergencyId);
      if (emergencyToFocus) {
        setSelectedEmergency(emergencyToFocus);
        setIsMapExpanded(true);
        setLocalFocusTrigger(prev => prev + 1);

        const clearTimer = setTimeout(() => {
          setFocusedEmergencyId(null);
        }, 1000);
        return () => clearTimeout(clearTimer);
      }
    }
  }, [focusedEmergencyId, focusTrigger, emergencies, setFocusedEmergencyId]);

  // Ref de seguimiento para notificaciones persistentes (si es necesario en el futuro)
  const lastReminderTimeRef = useRef<{ [key: string]: number }>({});

  // Las notificaciones de recordatorio y alertas de tiempo excedido ahora se manejan
  // de forma centralizada desde el servidor para evitar duplicados y saturación.

  // Efecto centralizado para actualizar estadísticas e historial
  useEffect(() => {
    updateStats(emergencies);
    if (onEmergenciesUpdate) {
      onEmergenciesUpdate(emergencies);
    }
  }, [emergencies, onEmergenciesUpdate]);

  const updateStats = (emergencyList: Emergency[]) => {
    setStats({
      total: emergencyList.length,
      active: emergencyList.filter(e => e.status === 'active').length,
      attending: emergencyList.filter(e => e.status === 'attending').length,
      resolved: emergencyList.filter(e => e.status === 'resolved').length,
      cancelled: emergencyList.filter(e => e.status === 'cancelled').length
    });
  };

  // Efecto para notificar cambios en emergencias al componente padre
  useEffect(() => {
    if (onEmergenciesUpdate) {
      onEmergenciesUpdate(emergencies);
    }
  }, [emergencies, onEmergenciesUpdate]);

  const handleViewDetails = (emergency: Emergency) => {
    setSelectedEmergency(emergency);
    setFocusedEmergencyId(emergency.id);
    setIsModalOpen(true);
    setIsQuietMode(true);
    setIsPanelExpanded(false);
    // Disparar el foco del mapa inmediatamente
    setLocalFocusTrigger(prev => prev + 1);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedEmergency(null);
    setIsQuietMode(false);
  };

  const handleOpenActions = (emergency: Emergency) => {
    setSelectedEmergency(emergency);
    setIsModalOpen(true);
    setIsQuietMode(true);
  };



  const handleEmergencyAction = async (action: string, data: any) => {
    try {
      console.log('🚀 [Dashboard] Ejecutando acción:', action, data);

      // 1. Enviar acción al servidor a través de WebSocket
      const message = {
        type: action === 'comment' ? 'emergency_comment' : `emergency_${action}`,
        emergencyId: data.emergencyId,
        text: data.text || '',
        notes: data.notes || '',
        operator: data.operator || (currentUser ? `@${currentUser.username}` : 'Operador Dashboard'),
        timestamp: new Date().toISOString()
      };

      console.log('📡 [Dashboard] Enviando mensaje WebSocket:', message);

      try {
        webSocketService.sendMessage(message);
      } catch (wsError) {
        console.warn('⚠️ [Dashboard] WebSocket no disponible, operando localmente');
      }

      // 2. Actualización Optimista Local
      setEmergencies(prev => prev.map(e => {
        if (e.id === data.emergencyId) {
          const updated = { ...e };

          if (action === 'resolve') {
            updated.status = 'resolved';
            updated.resolvedAt = new Date().toISOString();
            updated.resolutionNotes = data.notes;
          } else if (action === 'cancel') {
            updated.status = 'cancelled';
            updated.cancelledAt = new Date().toISOString();
            updated.cancellationReason = data.notes;
          } else if (action === 'attend') {
            updated.status = 'attending';
            updated.attendingAt = new Date().toISOString();
          } else if (action === 'assign') {
            updated.assignedOperator = data.operator;
          } else if (action === 'comment') {
            if (!updated.comments) updated.comments = [];
            updated.comments = [...updated.comments, {
              text: data.text || data.notes,
              operator: data.operator || 'Operador Dashboard',
              timestamp: new Date().toISOString()
            }];
          }

          // Sincronizar también la emergencia seleccionada si el modal está abierto
          if (selectedEmergency && selectedEmergency.id === e.id) {
            setSelectedEmergency(updated);
          }

          return updated;
        }
        return e;
      }));

      // 3. Mostrar notificación de éxito
      // 3. Mostrar notificación técnica unificada
      if (action !== 'comment') {
        const op = data.operator || (currentUser ? `@${currentUser.username}` : '@Sistema');

        const actionLabels: Record<string, string> = {
          'attend': 'ATENDER',
          'resolve': 'RESOLVER',
          'cancel': 'CANCELAR',
          'assign': 'ASIGNAR'
        };

        const statusLabels: Record<string, string> = {
          'attend': 'EN GESTIÓN',
          'resolve': 'FINALIZADO',
          'cancel': 'ANULADO'
        };

        const types: Record<string, 'attending' | 'resolved' | 'cancelled' | 'info'> = {
          'attend': 'attending',
          'resolve': 'resolved',
          'cancel': 'cancelled'
        };

        const emergencyObj = emergencies.find(e => e.id === data.emergencyId);

        addToast({
          type: types[action] || 'info',
          title: `#${data.emergencyId.split('_')[1] || data.emergencyId.substring(0, 6)}`,
          message: `ACCIÓN: ${actionLabels[action] || action.toUpperCase()} | ESTADO: ${statusLabels[action] || 'ACTUALIZADO'} | OP: ${op}`,
          emergency: emergencyObj
        });
      }

    } catch (error) {
      console.error('Error ejecutando acción:', error);
      notificationService.showError('Error al procesar la acción de emergencia');
    }
  };

  const handleViewAllNewEmergencies = () => {
    if (newEmergencyCount > 0) {
      // Mostrar la primera emergencia activa
      const activeEmergency = emergencies.find(e => e.status === 'active' || e.status === 'attending');
      if (activeEmergency) {
        handleViewDetails(activeEmergency);
        setNewEmergencyCount(0);
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-red-400';
      case 'attending': return 'text-orange-400';
      case 'resolved': return 'text-green-400';
      case 'cancelled': return 'text-slate-400';
      default: return 'text-slate-300';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />;
      case 'attending': return <span className="w-2 h-2 rounded-full bg-orange-500" />;
      case 'resolved': return <span className="w-2 h-2 rounded-full bg-green-500" />;
      case 'cancelled': return <span className="w-2 h-2 rounded-full bg-slate-500" />;
      default: return <span className="w-2 h-2 rounded-full bg-blue-500" />;
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('es-ES', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const getElapsedTime = (activatedAt: string) => {
    const now = new Date();
    const activated = new Date(activatedAt);
    const diff = now.getTime() - activated.getTime();
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}:${seconds.toString().padStart(2, '0')} `;
  };

  return (
    <div className={`relative flex flex-col w-full h-full overflow-hidden ${className}`}>
      {/* Mapa como Fondo Absoluto sin z-index para que Leaflet pane index (400-700) suba naturalmente */}
      <div className="absolute inset-0 transition-all duration-1000">
        <EmergencyMap
          emergencies={isModalOpen && selectedEmergency
            ? [selectedEmergency]
            : (statusFilter ? emergencies.filter(e => e.status === statusFilter) : emergencies)}
          height="100%"
          onEmergencySelect={handleViewDetails}
          onManageEmergency={handleOpenActions}
          focusEmergencyId={isModalOpen && selectedEmergency ? selectedEmergency.id : (focusedEmergencyId || null)}
          focusTrigger={localFocusTrigger}
          isTacticalMode={isModalOpen}
          onInteractionChange={setIsMapInteracting}
        />
        {/* Viñeta Cinematográfica Táctica - Dark Lens Focus */}
        <div className={`absolute inset-0 pointer-events-none z-[452] transition-all duration-1000 ${isModalOpen
          ? 'bg-[radial-gradient(circle_at_30%_50%,transparent_0%,rgba(0,0,0,0.5)_45%,rgba(0,0,0,0.9)_80%,rgba(0,0,0,1)_100%)]'
          : (isDarkMode ? 'shadow-[inset_0_0_100px_rgba(0,0,0,0.8)]' : 'shadow-[inset_0_0_60px_rgba(0,0,0,0.1)]')
          }`}></div>

        {/* Capas de Degradado y Desenfoque Atmosférico - Máscara Circular Real */}
        {isModalOpen && (
          <div className="absolute inset-0 pointer-events-none z-[453] overflow-hidden mask-spotlight">
            {/* Esquina Superior Izquierda - Brillo Táctico Suave */}
            <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-[radial-gradient(circle_at_center,rgba(30,58,138,0.2)_0%,transparent_80%)] blur-[120px]"></div>

            {/* Esquina Inferior Derecha - Penumbra Profunda */}
            <div className="absolute -bottom-[5%] -right-[5%] w-[60%] h-[60%] bg-[radial-gradient(circle_at_center,rgba(0,0,0,1)_0%,transparent_90%)] blur-[100px]"></div>

            {/* Desenfoque de Lente Perimetral ( Lens Blur ) Intensificado */}
            <div className="absolute inset-0 backdrop-blur-[8px] opacity-60"></div>
          </div>
        )}

        {isDarkMode && !isModalOpen && (
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-transparent to-slate-950/80 pointer-events-none z-[450]"></div>
        )}
      </div>

      {/* Información Táctica Flotante ( HUD ) - Posicionado inferior izquierda (Cerca del sidebar) */}
      {isModalOpen && selectedEmergency && (
        <div className={`absolute left-[90px] bottom-[40px] z-[480] pointer-events-none transition-all duration-700 delay-100 ${isDarkMode ? 'text-white/70' : 'text-slate-900/70'} animate-fade-in select-none ${isMapInteracting ? 'opacity-0 scale-95 blur-sm' : 'opacity-100 scale-100 blur-none'}`}>
          <div className="flex flex-col gap-6 font-mono tracking-tight">

            <div className="flex gap-10">
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.4em] mb-1 opacity-40">Jurisdicción / Ciudad</p>
                <p className="text-[11px] font-bold uppercase tracking-wider">
                  {typeof selectedEmergency.location.address === 'object' && selectedEmergency.location.address !== null
                    ? (selectedEmergency.location.address.city || 'Asunción')
                    : 'Asunción'}
                </p>
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.4em] mb-1 opacity-40">Barrio / Zona</p>
                <p className="text-[11px] font-bold uppercase tracking-wider">
                  {typeof selectedEmergency.location.address === 'object' && selectedEmergency.location.address !== null
                    ? (selectedEmergency.location.address.neighborhood || 'Zona Operativa')
                    : 'Zona Operativa'}
                </p>
              </div>
            </div>

            <div className="max-w-[380px]">
              <p className="text-[9px] font-black uppercase tracking-[0.4em] mb-1.5 opacity-40">Ref. Exacta</p>
              <p className="text-sm font-bold leading-tight uppercase tracking-tight">
                {typeof selectedEmergency.location.address === 'string'
                  ? selectedEmergency.location.address
                  : (selectedEmergency.location.address?.fullAddress || 'Calle e/ Avda.')}
              </p>
            </div>

            <div className="space-y-4 pt-4 border-t border-white/5">
              <div className="flex gap-10">
                <div>
                  <p className="text-[8px] uppercase tracking-[0.2em] opacity-30 mb-0.5">Latitud</p>
                  <p className="text-lg font-bold tracking-tighter leading-none">{selectedEmergency.location.latitude.toFixed(6)}</p>
                </div>
                <div>
                  <p className="text-[8px] uppercase tracking-[0.2em] opacity-30 mb-0.5">Longitud</p>
                  <p className="text-lg font-bold tracking-tighter leading-none">{selectedEmergency.location.longitude.toFixed(6)}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contenedor Flotante de la UI z-[500] (debajo de popups 700 y tooltips 650) */}
      <div className={`absolute inset-0 flex flex-col pointer-events-none pt-4 px-4 pb-0 overflow-hidden z-[500] transition-all duration-700 ${isModalOpen ? 'opacity-100' : 'opacity-100'}`}>

        {/* Encabezado Flotante - Se oculta en modo tactico */}
        <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between mb-2 sm:mb-4 pointer-events-auto backdrop-blur-3xl p-2.5 sm:p-4 rounded-2xl sm:rounded-[2rem] border shadow-[0_10px_40px_rgba(0,0,0,0.15)] shrink-0 transition-all duration-700 ${isModalOpen ? '-translate-y-24 opacity-0 invisible' : 'translate-y-0 opacity-100 visible'} ${isDarkMode
          ? 'bg-white/[0.02] border-white/10'
          : 'bg-white/[0.05] border-white/60'
          }`}>
          <div className="flex flex-col">
            <h2 className={`text-xs font-black uppercase tracking-[0.3em] leading-tight ${isDarkMode ? 'text-white/90' : 'text-slate-900'}`}>Centro de Control Operativo</h2>
            <p className={`text-[10px] font-mono mt-0.5 ${isDarkMode ? 'text-blue-400/60' : 'text-blue-600/60'}`}>RADAR DE EMERGENCIAS ACTIVO</p>
          </div>
          <div className="flex items-center space-x-2 sm:space-x-3 mt-2 sm:mt-0">
            {/* Botón de Notificaciones Nuevas */}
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

            {/* Selector de Audio */}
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

        {/* Estadísticas en Tiempo Real Flotantes - Solo visibles cuando NO hay modal */}
        {!isModalOpen && (
          <div className="grid grid-cols-5 gap-1 sm:gap-3 pointer-events-auto shrink-0 mb-2 sm:mb-4 transition-all duration-700 opacity-100 translate-y-0 scale-100">
            {[
              { id: 'total', label: 'Total', value: stats.total, color: 'slate' },
              { id: 'active', label: 'Activas', value: stats.active, color: 'red' },
              { id: 'attending', label: 'Atendiendo', value: stats.attending, color: 'orange' },
              { id: 'resolved', label: 'Resueltas', value: stats.resolved, color: 'green' },
              { id: 'cancelled', label: 'Canceladas', value: stats.cancelled, color: 'slate' }
            ].map((stat) => (
              <div
                key={stat.id}
                className={`backdrop-blur-3xl rounded-xl sm:rounded-3xl p-1.5 sm:p-4 border transition-all duration-500 cursor-pointer group shadow-[0_8px_32px_rgba(0,0,0,0.05)] relative overflow-hidden ${isDarkMode
                  ? (statusFilter === stat.id || (stat.id === 'total' && !statusFilter)
                    ? 'bg-white/[0.15] border-white/40 ring-2 ring-white/20'
                    : 'bg-white/[0.01] border-white/5 hover:bg-white/[0.05] hover:border-white/20')
                  : (statusFilter === stat.id || (stat.id === 'total' && !statusFilter)
                    ? 'bg-white/[0.25] border-white/80 ring-2 ring-blue-500/20'
                    : 'bg-white/[0.05] border-white/40 hover:bg-white/[0.15]')
                  } ${stat.color === 'red' ? 'hover:shadow-red-500/5' :
                    stat.color === 'orange' ? 'hover:shadow-orange-500/5' :
                      stat.color === 'green' ? 'hover:shadow-green-500/5' : ''
                  }`}
                onClick={() => {
                  if (stat.id === 'total') {
                    setStatusFilter(null);
                    setSelectedEmergency(null);
                    setLocalFocusTrigger(prev => prev + 1); // Forzar re-render del mapa
                  } else {
                    setStatusFilter(statusFilter === stat.id ? null : stat.id);
                    setSelectedEmergency(null);
                    setLocalFocusTrigger(prev => prev + 1);
                  }
                }}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                <div className="text-center">
                  <p className={`text-[8px] sm:text-xs font-medium mb-0 sm:mb-1 transition-colors ${isDarkMode ? 'text-slate-300' : 'text-slate-500'
                    } ${stat.color === 'red' ? 'group-hover:text-red-500' :
                      stat.color === 'orange' ? 'group-hover:text-orange-500' :
                        stat.color === 'green' ? 'group-hover:text-green-500' : 'group-hover:text-blue-500'
                    }`}>
                    {stat.label === 'Canceladas' ? (
                      <>
                        <span className="sm:hidden">Canc.</span>
                        <span className="hidden sm:inline">Canceladas</span>
                      </>
                    ) : stat.label}
                  </p>
                  <p className={`text-sm sm:text-xl font-bold font-mono transition-transform group-hover:scale-105 ${stat.color === 'red' ? 'text-red-500' :
                    stat.color === 'orange' ? 'text-orange-500' :
                      stat.color === 'green' ? 'text-green-500' :
                        (isDarkMode ? 'text-white' : 'text-slate-900')
                    }`}>
                    {stat.value}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Espaciador flexible para mantener panel al fondo */}
        <div className="flex-1 min-h-[20px]"></div>

        {/* Panel de Alertas Activas (Flotante Expandible en la base) - Diseño Ultra-Transparente */}
        <div className={`mt-auto w-full backdrop-blur-md border border-b-0 rounded-t-[2rem] shadow-[0_-10px_40px_rgba(0,0,0,0.15)] flex flex-col overflow-hidden pointer-events-auto transition-all duration-700 ease-in-out relative ${isDarkMode
          ? 'bg-black/20 border-white/5'
          : 'bg-white/10 border-white/20'
          } ${isPanelExpanded ? 'max-h-[300px] sm:max-h-[110px]' : 'max-h-[60px] sm:max-h-[48px]'} ${isModalOpen ? 'translate-y-40' : 'translate-y-0'}`}>

          {/* Header del Panel */}
          <div
            onClick={() => setIsPanelExpanded(!isPanelExpanded)}
            className={`w-full px-6 py-2 flex flex-row items-center justify-between border-b relative overflow-hidden cursor-pointer transition-all duration-300 shrink-0 h-[60px] sm:h-[48px] ${isDarkMode
              ? 'text-white border-white/5 bg-white/[0.01] hover:bg-white/[0.03]'
              : 'text-slate-900 border-slate-200/10 bg-white/[0.01] hover:bg-white/[0.05]'
              }`}
          >
            {emergencies.filter(e => e.status === 'active' || e.status === 'attending').length > 0 && (
              <div className="absolute inset-0 bg-red-500/5 animate-pulse pointer-events-none"></div>
            )}

            <div className="flex items-center space-x-4 relative z-10 w-full lg:w-auto">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-red-500 animate-ping"></div>
                <span className="font-black text-[10px] uppercase tracking-[0.2em]">Live Feed</span>
              </div>
              <span className="bg-red-500/10 text-red-500 py-1 px-3 rounded-lg text-[10px] font-black border border-red-500/10 whitespace-nowrap">
                {emergencies.filter(e => e.status === 'active' || e.status === 'attending').length} Alertas
              </span>
            </div>

            {/* Icono de Expandir/Contraer */}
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
            {emergencies.filter(e => e.status === 'active' || e.status === 'attending').length === 0 ? (
              <div className="text-center py-8 flex flex-col items-center justify-center">
                <div className="w-14 h-14 bg-green-500/10 rounded-full flex items-center justify-center mb-4 border border-green-500/20">
                  <span className="text-2xl opacity-60">✅</span>
                </div>
                <h3 className={`text-base font-semibold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>Sin emergencias activas</h3>
                <p className={`${isDarkMode ? 'text-slate-400' : 'text-slate-500'} text-sm`}>El sistema está funcionando normalmente.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {emergencies
                  .filter(e => e.status === 'active' || e.status === 'attending')
                  .map((emergency) => (
                    <div
                      key={emergency.id}
                      onClick={() => handleViewDetails(emergency)}
                      className={`group flex flex-col lg:flex-row lg:items-center justify-between backdrop-blur-[2px] border rounded-xl p-2 transition-all duration-500 w-full relative overflow-hidden cursor-pointer ${isDarkMode
                        ? 'bg-white/[0.01] border-white/5 hover:bg-white/[0.03]'
                        : 'bg-white/[0.01] border-white/10 hover:bg-white/[0.04]'
                        }`}
                    >
                      <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>


                      {/* Info Básica */}
                      <div className="flex items-center space-x-3 lg:mb-0 w-full lg:w-auto min-w-0">
                        <span className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${isDarkMode ? 'bg-black/40 border-white/5' : 'bg-slate-50 border-slate-200'}`}>
                          {getStatusIcon(emergency.status)}
                        </span>
                        <div className="flex items-center space-x-2 min-w-0 truncate">
                          <h4 className={`font-bold text-sm shrink-0 ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                            #{emergency.id.split('_')[1]}
                          </h4>
                          <span className={`${isDarkMode ? 'text-slate-600' : 'text-slate-300'}`}>|</span>
                          <p className={`text-xs truncate ${isDarkMode ? 'text-slate-300' : 'text-slate-500'}`}>
                            <span className="font-medium">{emergency.userProfile?.name || 'Invitado'}</span>
                            <span className="mx-1 opacity-50">•</span>
                            <span>{emergency.location?.address?.city || 'Localizando...'}</span>
                          </p>
                          <span className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold ${getStatusColor(emergency.status)} bg-black/40 border border-white/10 hidden md:inline-block outline outline-1 outline-white/5`}>
                            {emergency.status.toUpperCase()}
                          </span>
                        </div>
                      </div>

                      {/* Acciones Rápidas */}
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
                          className="flex-1 lg:flex-none px-3 py-1 bg-blue-500/80 hover:bg-blue-600 text-white rounded-lg text-[10px] font-bold transition-all"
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
      </div>

      {/* Botón de Reconexión */}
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

      {/* Modal de Detalles de Emergencia */}
      <EmergencyDetailsModal
        emergency={selectedEmergency}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onAction={handleEmergencyAction}
      />
    </div>
  );
};

export default LiveEmergencyDisplay;
