import React, { useState, useEffect } from 'react';
import { webSocketService, Emergency } from '../services/WebSocketService';
import { notificationService } from '../services/NotificationService';
import EmergencyDetailsModal from './EmergencyDetailsModal';
import EmergencyActions from './EmergencyActions';

interface LiveEmergencyDisplayProps {
  className?: string;
  onViewHistory?: (status?: string) => void;
  onEmergenciesUpdate?: (emergencies: Emergency[]) => void;
}

const LiveEmergencyDisplay: React.FC<LiveEmergencyDisplayProps> = ({ className = '', onViewHistory, onEmergenciesUpdate }) => {
  const [emergencies, setEmergencies] = useState<Emergency[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isActionsModalOpen, setIsActionsModalOpen] = useState(false);
  const [newEmergencyCount, setNewEmergencyCount] = useState(0);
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
        
        // Usar las estadísticas del servidor en lugar de calcularlas
        if (data.total !== undefined && data.active !== undefined && 
            data.resolved !== undefined && data.cancelled !== undefined) {
          setStats({
            total: data.total,
            active: data.active,
            attending: data.attending || 0,
            resolved: data.resolved,
            cancelled: data.cancelled
          });
        } else {
          // Fallback: calcular desde las emergencias activas
          updateStats(data.activeEmergencies);
        }
      }
    };

    const handleEmergencyActivated = (data: any) => {
      if (data.emergency) {
        setEmergencies(prev => [...prev, data.emergency]);
        
        // Usar las estadísticas del servidor
        if (data.total !== undefined && data.active !== undefined && 
            data.resolved !== undefined && data.cancelled !== undefined) {
          setStats({
            total: data.total,
            active: data.active,
            attending: data.attending || 0,
            resolved: data.resolved,
            cancelled: data.cancelled
          });
        } else {
          // Fallback: calcular desde las emergencias actuales
          updateStats([...emergencies, data.emergency]);
        }
        
        // Incrementar contador de nuevas emergencias
        setNewEmergencyCount(prev => prev + 1);
        
        // Mostrar notificación
        notificationService.notifyNewEmergency(data.emergency);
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
        
        // Usar las estadísticas del servidor
        if (data.total !== undefined && data.active !== undefined && 
            data.resolved !== undefined && data.cancelled !== undefined) {
          setStats({
            total: data.total,
            active: data.active,
            attending: data.attending || 0,
            resolved: data.resolved,
            cancelled: data.cancelled
          });
        } else {
          // Fallback: calcular desde las emergencias actuales
          updateStats(emergencies.map(emergency => 
            emergency.id === data.emergency.id 
              ? data.emergency 
              : emergency
          ));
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

        // Usar las estadísticas del servidor
        if (data.total !== undefined && data.active !== undefined &&
            data.resolved !== undefined && data.cancelled !== undefined) {
          setStats({
            total: data.total,
            active: data.active,
            attending: data.attending || 0,
            resolved: data.resolved,
            cancelled: data.cancelled
          });
        } else {
          // Fallback: calcular desde las emergencias actuales
          updateStats(emergencies.map(emergency =>
            emergency.id === data.emergency.id
              ? data.emergency
              : emergency
          ));
        }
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

        // Usar las estadísticas del servidor
        if (data.total !== undefined && data.active !== undefined &&
            data.attending !== undefined && data.resolved !== undefined && data.cancelled !== undefined) {
          setStats({
            total: data.total,
            active: data.active,
            attending: data.attending || 0,
            resolved: data.resolved,
            cancelled: data.cancelled
          });
        } else {
          // Fallback: calcular desde las emergencias actuales
          updateStats(emergencies.map(emergency =>
            emergency.id === data.emergency.id
              ? data.emergency
              : emergency
          ));
        }
      }
    };

    const handleLocationUpdate = (data: any) => {
      if (data.emergency) {
        setEmergencies(prev => 
          prev.map(emergency => 
            emergency.id === data.emergency.id 
              ? data.emergency 
              : emergency
          )
        );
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
    };
  }, []); // [] para que solo se ejecute una vez al montar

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
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedEmergency(null);
  };

  const handleOpenActions = (emergency: Emergency) => {
    setSelectedEmergency(emergency);
    setIsActionsModalOpen(true);
  };

  const handleCloseActions = () => {
    setIsActionsModalOpen(false);
    setSelectedEmergency(null);
  };

  const handleEmergencyAction = async (action: string, data: any) => {
    try {
      console.log('Ejecutando acción:', action, data);
      
      // Enviar acción al servidor a través de WebSocket
      const message = {
        type: `emergency_${action}`,
        emergencyId: data.emergencyId,
        notes: data.notes,
        operator: data.operator,
        timestamp: data.timestamp
      };
      
      // Enviar mensaje al servidor
      webSocketService.sendMessage(message);
      
      // Mostrar notificación de éxito
      notificationService.showSuccess(`Emergencia ${action === 'resolve' ? 'resuelta' : action === 'cancel' ? 'cancelada' : 'atendida'} exitosamente`);
      
    } catch (error) {
      console.error('Error ejecutando acción:', error);
      notificationService.showError('Error ejecutando la acción');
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
      case 'active': return '🚨';
      case 'attending': return '👨‍🚒';
      case 'resolved': return '✅';
      case 'cancelled': return '❌';
      default: return '⏳';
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
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className={`space-y-6 w-full max-w-7xl mx-auto ${className}`}>
      {/* Encabezado de la Sección */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white mb-1">Emergencias en Tiempo Real</h2>
          <p className="text-sm text-slate-400">Monitoreo y gestión de alertas activas</p>
        </div>
        <div className="flex items-center space-x-3">
          {/* Botón de Notificaciones Nuevas */}
          {newEmergencyCount > 0 && (
            <button
              onClick={handleViewAllNewEmergencies}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg font-semibold animate-pulse flex items-center space-x-2"
            >
              <span>🚨</span>
              <span>Ver {newEmergencyCount} Nueva{newEmergencyCount > 1 ? 's' : ''}</span>
            </button>
          )}
          
          <div className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-400' : 'bg-red-400'}`}></div>
          <span className={`text-sm font-medium ${isConnected ? 'text-green-400' : 'text-red-400'}`}>
            {isConnected ? 'Conectado' : 'Desconectado'}
          </span>
        </div>
      </div>

      {/* Estadísticas en Tiempo Real */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div 
          className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 shadow-xl hover:bg-white/10 hover:border-white/20 transition-all duration-200 cursor-pointer group"
          onClick={() => onViewHistory && onViewHistory()}
        >
          <div className="text-center">
            <p className="text-slate-400 text-sm font-medium mb-2 group-hover:text-white transition-colors">Total</p>
            <p className="text-3xl font-bold text-white group-hover:scale-105 transition-transform">{stats.total}</p>
            <p className="text-xs text-slate-500 mt-2 group-hover:text-slate-400 transition-colors">Click para ver historial</p>
          </div>
        </div>
        <div 
          className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 shadow-xl hover:bg-red-500/10 hover:border-red-500/20 transition-all duration-200 cursor-pointer group"
          onClick={() => onViewHistory && onViewHistory('active')}
        >
          <div className="text-center">
            <p className="text-slate-400 text-sm font-medium mb-2 group-hover:text-red-400 transition-colors">Activas</p>
            <p className="text-3xl font-bold text-red-400 group-hover:scale-105 transition-transform">{stats.active}</p>
            <p className="text-xs text-slate-500 mt-2 group-hover:text-red-400/70 transition-colors">Click para ver activas</p>
          </div>
        </div>
        <div
          className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 shadow-xl hover:bg-orange-500/10 hover:border-orange-500/20 transition-all duration-200 cursor-pointer group"
          onClick={() => onViewHistory && onViewHistory('attending')}
        >
          <div className="text-center">
            <p className="text-slate-400 text-sm font-medium mb-2 group-hover:text-orange-400 transition-colors">Atendiendo</p>
            <p className="text-3xl font-bold text-orange-400 group-hover:scale-105 transition-transform">{stats.attending}</p>
            <p className="text-xs text-slate-500 mt-2 group-hover:text-orange-400/70 transition-colors">Click para ver en atención</p>
          </div>
        </div>
        <div 
          className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 shadow-xl hover:bg-green-500/10 hover:border-green-500/20 transition-all duration-200 cursor-pointer group"
          onClick={() => onViewHistory && onViewHistory('resolved')}
        >
          <div className="text-center">
            <p className="text-slate-400 text-sm font-medium mb-2 group-hover:text-green-400 transition-colors">Resueltas</p>
            <p className="text-3xl font-bold text-green-400 group-hover:scale-105 transition-transform">{stats.resolved}</p>
            <p className="text-xs text-slate-500 mt-2 group-hover:text-green-400/70 transition-colors">Click para ver resueltas</p>
          </div>
        </div>
        <div 
          className="bg-white/5 backdrop-blur-sm rounded-xl p-6 border border-white/10 shadow-xl hover:bg-slate-500/10 hover:border-slate-500/20 transition-all duration-200 cursor-pointer group"
          onClick={() => onViewHistory && onViewHistory('cancelled')}
        >
          <div className="text-center">
            <p className="text-slate-400 text-sm font-medium mb-2 group-hover:text-slate-300 transition-colors">Canceladas</p>
            <p className="text-3xl font-bold text-slate-400 group-hover:scale-105 transition-transform">{stats.cancelled}</p>
            <p className="text-xs text-slate-500 mt-2 group-hover:text-slate-300/70 transition-colors">Click para ver canceladas</p>
          </div>
        </div>
      </div>

      {/* Lista de Emergencias */}
      <div className="bg-white/5 backdrop-blur-sm rounded-3xl border border-white/10 overflow-hidden shadow-2xl">
        <div className="px-8 py-6 border-b border-white/10 bg-white/5">
          <h3 className="text-xl font-semibold text-white">Emergencias Activas</h3>
        </div>
        
        <div className="p-8">
          {emergencies.filter(e => e.status === 'active' || e.status === 'attending').length === 0 ? (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-green-500/30">
                <span className="text-4xl">✅</span>
              </div>
              <h3 className="text-xl font-semibold text-white mb-3">No hay emergencias activas</h3>
              <p className="text-slate-400 text-lg">El sistema está funcionando normalmente</p>
            </div>
          ) : (
            <div className="space-y-6">
              {emergencies
                .filter(e => e.status === 'active' || e.status === 'attending')
                .map((emergency) => (
                  <div key={emergency.id} className="bg-white/5 rounded-2xl p-6 border border-white/10 hover:bg-white/10 transition-all duration-200">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-4 mb-4">
                          <span className="text-3xl">{getStatusIcon(emergency.status)}</span>
                          <div>
                            <h4 className="text-white font-bold text-lg">
                              Emergencia #{emergency.id.split('_')[1]}
                            </h4>
                            <p className="text-slate-400 text-sm">
                              Activada: {formatTime(emergency.activatedAt)}
                            </p>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-sm">
                          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                            <p className="text-slate-400 font-medium mb-2">Tipo de Activación</p>
                            <p className="text-white font-semibold">{emergency.triggerType}</p>
                          </div>
                          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                            <p className="text-slate-400 font-medium mb-2">Tiempo Transcurrido</p>
                            <p className="text-red-400 font-mono font-bold text-lg">
                              {getElapsedTime(emergency.activatedAt)}
                            </p>
                          </div>
                          {emergency.location && (
                            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                              <p className="text-slate-400 font-medium mb-2">Ubicación</p>
                              <p className="text-white font-mono text-sm">
                                {emergency.location.latitude?.toFixed(6)}, {emergency.location.longitude?.toFixed(6)}
                              </p>
                            </div>
                          )}

                          {/* Información del Perfil del Usuario */}
                          {emergency.userProfile && Object.keys(emergency.userProfile).length > 0 && (
                            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                              <p className="text-slate-400 font-medium mb-2">👤 Usuario</p>
                              <div className="space-y-1">
                                {emergency.userProfile.firstName && emergency.userProfile.lastName ? (
                                  <p className="text-white font-semibold text-sm">
                                    {emergency.userProfile.firstName} {emergency.userProfile.lastName}
                                  </p>
                                ) : emergency.userProfile.fullName ? (
                                  <p className="text-white font-semibold text-sm">
                                    {emergency.userProfile.fullName}
                                  </p>
                                ) : null}
                                {emergency.userProfile.documentNumber && (
                                  <p className="text-white font-mono text-xs">
                                    CI: {emergency.userProfile.documentNumber}
                                  </p>
                                )}
                                {emergency.userProfile.phoneNumber && (
                                  <p className="text-white font-mono text-xs">
                                    📞 {emergency.userProfile.phoneNumber}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Contacto de Emergencia del Perfil */}
                          {emergency.userProfile?.emergencyContactName && (
                            <div className="bg-orange-500/10 rounded-xl p-4 border border-orange-500/20">
                              <p className="text-orange-400 font-medium mb-2">🚨 Contacto Emergencia</p>
                              <div className="space-y-1">
                                <p className="text-white font-semibold text-sm">
                                  {emergency.userProfile.emergencyContactName}
                                </p>
                                {emergency.userProfile.emergencyContactPhone && (
                                  <p className="text-white font-mono text-xs">
                                    📞 {emergency.userProfile.emergencyContactPhone}
                                  </p>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Solo mostrar si hay contactos SMS válidos */}
                          {emergency.contacts && emergency.contacts.filter(c => c.phone && c.phone.trim() !== '').length > 0 && (
                            <div className="bg-white/5 rounded-xl p-4 border border-white/10">
                              <p className="text-slate-400 font-medium mb-2">Contactos SMS</p>
                              <p className="text-white font-semibold">
                                {emergency.contacts.filter(c => c.phone && c.phone.trim() !== '').length} notificados
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="flex flex-col items-end space-y-4 ml-6">
                        <span className={`px-4 py-2 rounded-full text-sm font-bold ${getStatusColor(emergency.status)} bg-white/10 border border-white/20`}>
                          {emergency.status.toUpperCase()}
                        </span>
                                                 <button 
                           onClick={() => handleViewDetails(emergency)}
                           className="bg-blue-500/20 hover:bg-blue-500/30 px-6 py-3 rounded-xl border border-blue-500/30 transition-all duration-200 text-blue-400 text-sm font-medium hover:scale-105"
                         >
                           Ver Detalles
                         </button>
                         <button 
                           onClick={() => handleOpenActions(emergency)}
                           className="bg-purple-500/20 hover:bg-purple-500/30 px-6 py-3 rounded-xl border border-purple-500/30 transition-all duration-200 text-purple-400 text-sm font-medium hover:scale-105"
                         >
                           Gestionar
                         </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Botón de Reconexión */}
      {!isConnected && (
        <div className="text-center">
          <button 
            onClick={() => webSocketService.reconnect()}
            className="bg-red-500/20 hover:bg-red-500/30 px-8 py-4 rounded-2xl border border-red-500/30 transition-all duration-200 text-red-400 font-semibold text-lg hover:scale-105"
          >
            🔄 Reconectar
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

       {/* Modal de Acciones de Emergencia */}
       {selectedEmergency && (
         <EmergencyActions
           emergency={selectedEmergency}
           isOpen={isActionsModalOpen}
           onAction={handleEmergencyAction}
           onClose={handleCloseActions}
         />
       )}
    </div>
  );
};

export default LiveEmergencyDisplay;
