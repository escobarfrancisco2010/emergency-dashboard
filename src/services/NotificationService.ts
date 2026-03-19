class NotificationService {
  private audioContext: AudioContext | null = null;
  private notificationSound: AudioBuffer | null = null;
  private isNotificationEnabled = true;
  private isSoundEnabled = true;
  private isVisualEnabled = true;

  constructor() {
    this.initAudioContext();
    this.requestNotificationPermission();
  }

  private async initAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      await this.loadNotificationSound();
    } catch (error) {
      console.warn('No se pudo inicializar el contexto de audio:', error);
    }
  }

  private async loadNotificationSound() {
    try {
      // Crear un tono de alerta simple
      const sampleRate = this.audioContext!.sampleRate;
      const duration = 0.5; // 500ms
      const frequency = 800; // Hz
      const frames = sampleRate * duration;

      const buffer = this.audioContext!.createBuffer(1, frames, sampleRate);
      const channelData = buffer.getChannelData(0);

      for (let i = 0; i < frames; i++) {
        channelData[i] = Math.sin(2 * Math.PI * frequency * i / sampleRate) * 0.3;
      }

      this.notificationSound = buffer;
    } catch (error) {
      console.warn('No se pudo cargar el sonido de notificación:', error);
    }
  }

  private async requestNotificationPermission() {
    if ('Notification' in window) {
      if (Notification.permission === 'default') {
        await Notification.requestPermission();
      }
    }
  }

  public async playNotificationSound() {
    if (!this.isSoundEnabled || !this.audioContext || !this.notificationSound) {
      return;
    }

    try {
      const source = this.audioContext.createBufferSource();
      source.buffer = this.notificationSound;
      source.connect(this.audioContext.destination);
      source.start(0);
    } catch (error) {
      console.warn('No se pudo reproducir el sonido de notificación:', error);
    }
  }

  public showBrowserNotification(title: string, options: NotificationOptions = {}) {
    if (!this.isNotificationEnabled || !('Notification' in window)) {
      return;
    }

    if (Notification.permission === 'granted') {
      try {
        // En navegadores, 'actions' solo se admite en ServiceWorkerRegistration.showNotification()
        // El constructor 'new Notification()' fallará en Chrome/Edge si se incluyen acciones
        const { actions, ...safeOptions } = options as any;
        
        const notification = new Notification(title, {
          icon: '/assets/logo_v3.PNG',
          badge: '/assets/logo_v3.PNG',
          tag: options.tag || 'emergency-alert',
          requireInteraction: true,
          silent: false,
          vibrate: [200, 100, 200, 100, 500],
          ...safeOptions
        });

        // Manejar el clic para enfocar la ventana y navegar
        notification.onclick = () => {
          window.focus();
          if (options.data?.id) {
            window.dispatchEvent(new CustomEvent('notification-click', { 
              detail: { emergencyId: options.data.id } 
            }));
          }
          notification.close();
        };

        // Auto-cerrar después de 15 segundos
        setTimeout(() => {
          notification.close();
        }, 15000);

        return notification;
      } catch (error) {
        console.warn('No se pudo mostrar la notificación nativa:', error);
        return null;
      }
    }
  }

  public triggerVisualAlert() {
    if (!this.isVisualEnabled) {
      return;
    }

    // Crear un flash visual en la página
    const flash = document.createElement('div');
    flash.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background: rgba(239, 68, 68, 0.3);
      z-index: 9999;
      pointer-events: none;
      animation: emergency-flash 0.5s ease-out;
    `;

    // Agregar la animación CSS
    if (!document.getElementById('emergency-flash-style')) {
      const style = document.createElement('style');
      style.id = 'emergency-flash-style';
      style.textContent = `
        @keyframes emergency-flash {
          0% { opacity: 0; }
          50% { opacity: 1; }
          100% { opacity: 0; }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(flash);

    // Remover después de la animación
    setTimeout(() => {
      if (flash.parentNode) {
        flash.parentNode.removeChild(flash);
      }
    }, 500);
  }

  public async notifyNewEmergency(emergency: any) {
    const title = '🚨 ¡ALERTA DE EMERGENCIA CRÍTICA!';
    
    // Construir un cuerpo más informativo
    const userName = emergency.userProfile?.fullName || 
                     `${emergency.userProfile?.firstName || ''} ${emergency.userProfile?.lastName || ''}`.trim() || 
                     'Usuario desconocido';
    
    const locationInfo = typeof emergency.location?.address === 'object' 
                         ? (emergency.location.address.neighborhood || emergency.location.address.city || '')
                         : (emergency.location?.address || '');

    const body = `USUARIO: ${userName}\nUBICACIÓN: ${locationInfo || 'Detectando...'}\nCANAL: ${emergency.triggerType || 'App Móvil'}`;

    // Flash visual
    this.triggerVisualAlert();

    // Notificación del navegador
    this.showBrowserNotification(title, {
      body: body,
      data: emergency,
      tag: `emergency-${emergency.id}`,
      image: emergency.location?.staticMapUrl || undefined,
      actions: [
        { action: 'view', title: '👉 VER DETALLE' }
      ]
    } as any);
  }

  public async notifyLocationUpdate(emergency: any) {
    const title = '📍 ACTUALIZACIÓN DE UBICACIÓN';
    const body = `Nueva ubicación para emergencia ${emergency.id}`;

    this.showBrowserNotification(title, {
      body: body,
      data: emergency
    });
  }

  public async notifyEmergencyResolved(emergency: any) {
    const title = '✅ EMERGENCIA RESUELTA';
    const body = `Emergencia ${emergency.id} ha sido resuelta`;

    this.showBrowserNotification(title, {
      body: body,
      data: emergency
    });
  }

  // Métodos para configurar las notificaciones
  public setSoundEnabled(enabled: boolean) {
    this.isSoundEnabled = enabled;
  }

  public setVisualEnabled(enabled: boolean) {
    this.isVisualEnabled = enabled;
  }

  public setNotificationEnabled(enabled: boolean) {
    this.isNotificationEnabled = enabled;
  }

  public isSoundEnabledState(): boolean {
    return this.isSoundEnabled;
  }

  public isVisualEnabledState(): boolean {
    return this.isVisualEnabled;
  }

  public isNotificationEnabledState(): boolean {
    return this.isNotificationEnabled;
  }

  public showSuccess(message: string) {
    this.showBrowserNotification('✅ Éxito', {
      body: message,
      icon: '/assets/logo_v3.PNG',
      tag: 'success-notification'
    });
  }

  public showError(message: string) {
    this.showBrowserNotification('❌ Error', {
      body: message,
      icon: '/assets/logo_v3.PNG',
      tag: 'error-notification'
    });
  }

  public async notifyReinforcements(emergency: any) {
    const title = '📢 SOLICITUD DE REFUERZOS';
    const body = `Detección de solicitud de refuerzos para la emergencia ${emergency.id.split('-')[0]}`;

    // Flash visual especial (más intenso)
    this.triggerReinforcementsAlert();

    // Notificación del navegador
    this.showBrowserNotification(title, {
      body: body,
      data: emergency,
      tag: 'reinforcements-alert',
      requireInteraction: true
    });
  }

  public triggerReinforcementsAlert() {
    if (!this.isVisualEnabled) return;

    // Crear múltiples flashes alternados
    let count = 0;
    const colors = ['rgba(6, 182, 212, 0.5)', 'rgba(239, 68, 68, 0.5)']; // Cian y Rojo
    
    const interval = setInterval(() => {
      const flash = document.createElement('div');
      flash.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: ${colors[count % 2]};
        z-index: 99999;
        pointer-events: none;
        animation: emergency-flash 0.3s ease-out;
      `;
      document.body.appendChild(flash);
      
      setTimeout(() => {
        if (flash.parentNode) flash.parentNode.removeChild(flash);
      }, 300);
      
      count++;
      if (count >= 6) clearInterval(interval);
    }, 400);
  }
}

// Instancia singleton
export const notificationService = new NotificationService();
export default NotificationService;
