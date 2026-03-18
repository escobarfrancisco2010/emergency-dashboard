import { useEffect, useState, useCallback, useRef } from 'react';
import { webSocketService } from '../services/WebSocketService';
import { notificationService } from '../services/NotificationService';
import { useNotifications } from '../contexts/NotificationContext';
import { useEmergencyStore } from '../stores/useEmergencyStore';
import { Emergency, WebSocketMessage } from '../types';

export const useWebSocketSync = (onEmergenciesUpdate?: (emergencies: Emergency[]) => void) => {
  const { addToast, setNotificationsHistory } = useNotifications();
  const {
    activeEmergencies: emergencies,
    setActiveEmergencies,
    addActiveEmergency,
    updateActiveEmergency,
    removeActiveEmergency,
  } = useEmergencyStore();

  const [isConnected, setIsConnected] = useState(webSocketService.isConnected());
  const [newEmergencyCount, setNewEmergencyCount] = useState(0);
  
  // Usar ref para evitar que el useEffect dependa de emergencias y cree un bucle infinito
  const emergenciesRef = useRef(emergencies);
  useEffect(() => {
    emergenciesRef.current = emergencies;
  }, [emergencies]);

  useEffect(() => {
    const handleConnected = () => {
      setIsConnected(true);
      setTimeout(() => {
        try {
          webSocketService.requestInitialData();
        } catch (error) {
          console.log('⚠️ Error enviando solicitud en conexión:', error);
        }
      }, 100);
    };

    const handleDisconnected = () => {
      setIsConnected(false);
    };

    const handleDashboardConnected = (data: any) => {
      if (data.activeEmergencies) {
        setActiveEmergencies(data.activeEmergencies);
      }
      if (data.notifications) {
        setNotificationsHistory(data.notifications);
      }
    };

    const handleEmergencyActivated = (data: WebSocketMessage) => {
      if (data.emergency) {
        addActiveEmergency(data.emergency);
        setNewEmergencyCount(prev => prev + 1);
        notificationService.notifyNewEmergency(data.emergency);

        addToast({
          type: 'emergency',
          title: 'NUEVA ALERTA',
          message: `Emergencia activada en ${data.emergency.location?.address?.city || 'ubicación actual'}.`,
          emergency: data.emergency,
        });
      }
    };

    const handleEmergencyResolved = (data: WebSocketMessage) => {
      if (data.emergency) {
        updateActiveEmergency(data.emergency);
        addToast({
          type: 'success',
          title: 'EMERGENCIA RESUELTA',
          message: `El usuario ha confirmado la resolución de la emergencia #${data.emergency.id.substring(0, 6)}.`,
          emergency: data.emergency,
        });
      }
    };

    const handleEmergencyCancelled = (data: WebSocketMessage) => {
      if (data.emergency) {
        updateActiveEmergency(data.emergency);
        addToast({
          type: 'info',
          title: 'EMERGENCIA CANCELADA',
          message: `El usuario ha cancelado la alerta #${data.emergency.id.substring(0, 6)}.`,
          emergency: data.emergency,
        });
      }
    };

    const handleNewNotification = (data: any) => {
      if (data.notification) {
        addToast(data.notification);
      }
    };

    const handleEmergencyAttended = (data: WebSocketMessage) => {
      if (data.emergency) {
        updateActiveEmergency(data.emergency);
      }
    };

    const handleLocationUpdate = (data: WebSocketMessage) => {
      if (data.emergency) {
        // Evitar procesar actualizaciones de ubicación para emergencias ya finalizadas
        // Esto previene errores de Leaflet al intentar mover marcadores en estados de transición
        const existing = emergenciesRef.current.find(e => e.id === data.emergency?.id);
        if (existing && (existing.status === 'resolved' || existing.status === 'cancelled')) {
          return;
        }
        updateActiveEmergency(data.emergency);
      }
    };

    const handleCommentAdded = (data: WebSocketMessage) => {
      if (data.emergency) {
        updateActiveEmergency(data.emergency);
      }
    };

    const handleReinforcementsRequest = (data: any) => {
       const emergency = data.emergency;
       if (emergency) {
          updateActiveEmergency(emergency);
          
          notificationService.notifyReinforcements(emergency);
          
          addToast({
             type: 'reinforcements',
             title: 'SOLICITUD DE REFUERZOS',
             message: `EL USUARIO ${emergency.userProfile?.name || 'EN RIESGO'} SOLICITA APOYO INMEDIATO.`,
             emergency: emergency,
          });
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
    webSocketService.on('mobile_reinforcements_request', handleReinforcementsRequest);
    webSocketService.on('new_notification', handleNewNotification);

    if (webSocketService.isConnected()) {
      setIsConnected(true);
      webSocketService.requestInitialData();
    }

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
      webSocketService.off('mobile_reinforcements_request', handleReinforcementsRequest);
      webSocketService.off('new_notification', handleNewNotification);
    };
  }, [addToast, onEmergenciesUpdate, setActiveEmergencies, setNotificationsHistory, addActiveEmergency, updateActiveEmergency]);

  return { isConnected, newEmergencyCount, setNewEmergencyCount };
};
