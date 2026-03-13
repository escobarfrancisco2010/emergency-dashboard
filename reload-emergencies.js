const { io } = require('socket.io-client');

class EmergencyReloader {
  constructor() {
    this.socket = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      console.log('🔌 Conectando al dashboard para recargar emergencias (via Socket.io)...');
      this.socket = io('http://localhost:3001/dashboard', {
        transports: ['websocket', 'polling']
      });

      this.socket.on('connect', () => {
        console.log('✅ Conectado al dashboard via Socket.io');
        resolve();
      });

      this.socket.on('connect_error', (error) => {
        console.error('❌ Error de conexión:', error.message);
        reject(error);
      });

      this.socket.on('message', (data) => {
        try {
          console.log('📨 Mensaje recibido:', data.type);

          if (data.type === 'dashboard_connected') {
            console.log('📊 Datos actuales:', {
              total: data.total,
              active: data.active,
              attending: data.attending,
              activeEmergencies: data.activeEmergencies?.length || 0
            });

            // Mostrar las emergencias activas
            if (data.activeEmergencies && data.activeEmergencies.length > 0) {
              console.log('🚨 Emergencias activas:');
              data.activeEmergencies.forEach((emergency, index) => {
                console.log(`  ${index + 1}. ${emergency.id} - ${emergency.status} - ${emergency.triggerType}`);
              });
            }
          }
        } catch (error) {
          console.error('❌ Error procesando mensaje:', error);
        }
      });
    });
  }

  async reloadEmergencies() {
    try {
      await this.connect();

      // Solicitar datos iniciales para ver el estado actual
      this.socket.emit('message', {
        type: 'request_initial_data',
        timestamp: new Date().toISOString()
      });

      console.log('📤 Solicitando datos iniciales...');

      // Esperar un poco
      await this.delay(2000);

      console.log('✅ Recarga completada - revisa los logs del servidor');

    } catch (error) {
      console.error('❌ Error en la recarga:', error);
    } finally {
      if (this.socket) {
        this.socket.disconnect();
      }
    }
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Ejecutar
async function runReload() {
  console.log('🚀 Recargando emergencias desde la base de datos...\n');

  const reloader = new EmergencyReloader();
  await reloader.reloadEmergencies();
}

runReload().catch(console.error);
