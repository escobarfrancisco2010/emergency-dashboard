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
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private listeners: Map<string, Function[]> = new Map();
  private isConnecting = false;

  constructor() {
    // Intentar conectar inmediatamente
    this.connect();

    // También intentar conectar después de un delay para asegurar que el servidor esté listo
    setTimeout(() => {
      if (!this.isConnected()) {
        console.log('🔄 Reintentando conexión inicial...');
        this.connect();
      }
    }, 2000);
  }

  private connect() {
    if (this.isConnecting || this.ws?.readyState === WebSocket.OPEN) {
      return;
    }

    this.isConnecting = true;

    try {
      // Detectar si estamos en HTTPS/WSS o HTTP/WS
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

      // Conectar al endpoint del dashboard
      const wsUrl = process.env.NODE_ENV === 'production'
        ? `${protocol}//${window.location.host}/dashboard`
        : 'ws://localhost:3001/dashboard';

      console.log('🔧 Contexto de conexión:', {
        NODE_ENV: process.env.NODE_ENV,
        isProduction: process.env.NODE_ENV === 'production',
        protocol: window.location.protocol,
        wsProtocol: protocol,
        wsUrl: wsUrl,
        windowLocation: window.location.host
      });

      console.log('🔌 Intentando conectar a:', wsUrl);
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('🔌 WebSocket conectado al servidor de emergencias');
        this.reconnectAttempts = 0;
        this.isConnecting = false;
        this.emit('connected', {});
      };

      this.ws.onmessage = (event) => {
        try {
          const data: WebSocketMessage = JSON.parse(event.data);
          this.handleMessage(data);
        } catch (error) {
          console.error('Error procesando mensaje WebSocket:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('🔌 WebSocket desconectado');
        this.isConnecting = false;
        this.emit('disconnected', {});
        this.scheduleReconnect();
      };

      this.ws.onerror = (error) => {
        console.error('Error en WebSocket:', error);
        this.isConnecting = false;
      };

    } catch (error) {
      console.error('Error conectando WebSocket:', error);
      this.isConnecting = false;
      this.scheduleReconnect();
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

  private scheduleReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);

      console.log(`🔄 Reintentando conexión en ${delay}ms (intento ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);

      setTimeout(() => {
        this.connect();
      }, delay);
    } else {
      console.error('❌ Máximo de intentos de reconexión alcanzado');
      this.emit('reconnect_failed', {});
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
    return this.ws?.readyState === WebSocket.OPEN;
  }

  public disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  public reconnect() {
    this.disconnect();
    this.reconnectAttempts = 0;
    this.connect();
  }

  public sendMessage(message: any) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
      console.log('📤 Mensaje enviado:', message);
    } else {
      console.error('❌ WebSocket no está conectado');
      throw new Error('WebSocket no está conectado');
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
      console.log('⚠️ No se pueden solicitar datos: WebSocket no conectado');
    }
  }
}

// Instancia singleton
export const webSocketService = new WebSocketService();

export default WebSocketService;
