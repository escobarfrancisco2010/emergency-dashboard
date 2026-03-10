import { io, Socket } from 'socket.io-client';

export interface Emergency {
  id: string;
  status: 'active' | 'resolved' | 'cancelled' | 'attending';
  triggerType: string;
  userProfile: any;
  medicalProfile?: any;
  location: any;
  contacts: any[];
  timestamp: string;
  activatedAt: string;
  lastLocationUpdate: string;
  resolvedAt?: string;
  resolutionNotes?: string;
  cancelledAt?: string;
  cancellationReason?: string;
  attendingAt?: string;
  assignedOperator?: string;
  comments?: {
    text: string;
    operator: string;
    timestamp: string;
  }[];
}

export interface WebSocketMessage {
  type: string;
  emergency?: Emergency;
  total?: number;
  activeEmergencies?: Emergency[];
  // Mensajes de la app móvil
  emergencyId?: string;
  triggerType?: string;
  userProfile?: any;
  location?: any;
  contacts?: any[];
  timestamp?: string;
  notes?: string;
  reason?: string;
}

class WebSocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Function[]> = new Map();
  private isConnecting = false;

  constructor() {
    // Intentar conectar inmediatamente
    this.connect();
  }

  private connect() {
    if (this.isConnecting || this.socket?.connected) {
      return;
    }

    this.isConnecting = true;

    try {
      // Detectar la URL base basándose en el entorno
      const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
      const baseUrl = process.env.NODE_ENV === 'production'
        ? `${protocol}//${window.location.host}`
        : 'http://localhost:3001';

      const socketUrl = `${baseUrl}/dashboard`;

      console.log('🔌 Intentando conectar con Socket.io a:', socketUrl);

      this.socket = io(socketUrl, {
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
        transports: ['websocket', 'polling']
      });

      this.socket.on('connect', () => {
        console.log('🔌 Socket.io conectado al servidor de emergencias');
        this.isConnecting = false;
        this.emit('connected', {});
      });

      this.socket.on('message', (data: WebSocketMessage) => {
        this.handleMessage(data);
      });

      this.socket.on('disconnect', (reason) => {
        console.log('🔌 Socket.io desconectado:', reason);
        this.isConnecting = false;
        this.emit('disconnected', { reason });
      });

      this.socket.on('connect_error', (error) => {
        console.error('❌ Error en conexión Socket.io:', error);
        this.isConnecting = false;
      });

    } catch (error) {
      console.error('Error inicializando Socket.io:', error);
      this.isConnecting = false;
    }
  }

  private handleMessage(data: WebSocketMessage) {
    console.log('📨 Mensaje recibido:', data.type);

    switch (data.type) {
      case 'dashboard_connected':
        this.emit('dashboard_connected', data);
        break;

      case 'emergency_activated':
        this.emit('emergency_activated', data);
        break;

      case 'emergency_resolved':
        this.emit('emergency_resolved', data);
        break;

      case 'emergency_cancelled':
        this.emit('emergency_cancelled', data);
        break;

      case 'location_update':
        this.emit('location_update', data);
        break;

      // Mensajes de la app móvil
      case 'mobile_emergency_activated':
        // Convertir mensaje móvil al formato del dashboard
        const mobileEmergency = {
          ...data,
          type: 'emergency_activated',
          emergency: {
            id: data.emergencyId || `mobile_${Date.now()}`,
            status: 'active',
            triggerType: data.triggerType || 'mobile_app',
            userProfile: data.userProfile || {},
            location: data.location || {},
            contacts: data.contacts || [],
            timestamp: data.timestamp || new Date().toISOString(),
            activatedAt: data.timestamp || new Date().toISOString()
          }
        };
        this.emit('emergency_activated', mobileEmergency);
        break;

      case 'mobile_location_update':
        const mobileLocationUpdate = {
          ...data,
          type: 'location_update',
          emergency: {
            id: data.emergencyId || 'unknown',
            location: {
              latitude: data.location?.latitude,
              longitude: data.location?.longitude,
              accuracy: data.location?.accuracy,
              timestamp: data.timestamp || new Date().toISOString()
            }
          }
        };
        this.emit('location_update', mobileLocationUpdate);
        break;

      case 'mobile_emergency_resolved':
        const mobileResolved = {
          ...data,
          type: 'emergency_resolved',
          emergency: {
            id: data.emergencyId || 'unknown',
            status: 'resolved',
            resolvedAt: data.timestamp || new Date().toISOString(),
            resolutionNotes: data.notes || ''
          }
        };
        this.emit('emergency_resolved', mobileResolved);
        break;

      case 'mobile_emergency_cancelled':
        const mobileCancelled = {
          ...data,
          type: 'emergency_cancelled',
          emergency: {
            id: data.emergencyId || 'unknown',
            status: 'cancelled',
            cancelledAt: data.timestamp || new Date().toISOString(),
            cancellationReason: data.reason || ''
          }
        };
        this.emit('emergency_cancelled', mobileCancelled);
        break;

      case 'emergency_attended':
        this.emit('emergency_attended', data);
        break;

      case 'comment_added':
        this.emit('comment_added', data);
        break;

      default:
        console.log('Tipo de mensaje no manejado:', data.type);
        this.emit(data.type, data); // Emitir por defecto para flexibilidad
    }
  }

  // Métodos públicos para el dashboard
  public on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  public off(event: string, callback: Function) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  public emit(event: string, data: any) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error('Error en callback del evento', event, ':', error);
        }
      });
    }
  }

  public isConnected(): boolean {
    return this.socket?.connected || false;
  }

  public disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  public reconnect() {
    this.disconnect();
    this.connect();
  }

  public sendMessage(message: any) {
    if (this.socket && this.socket.connected) {
      this.socket.emit('message', message);
      console.log('📤 Mensaje enviado:', message);
    } else {
      console.error('❌ Socket.io no está conectado');
      throw new Error('Socket.io no está conectado');
    }
  }

  public requestInitialData() {
    if (this.isConnected()) {
      console.log('📤 Solicitando datos iniciales del dashboard...');
      this.sendMessage({
        type: 'request_initial_data',
        timestamp: new Date().toISOString()
      });
    } else {
      console.log('⚠️ No se pueden solicitar datos: Socket no conectado');
    }
  }
}

// Instancia singleton
export const webSocketService = new WebSocketService();

export default WebSocketService;
