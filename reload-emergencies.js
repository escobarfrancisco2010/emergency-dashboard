const WebSocket = require('ws');

class EmergencyReloader {
  constructor() {
    this.ws = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      console.log('🔌 Conectando al dashboard para recargar emergencias...');
      this.ws = new WebSocket('ws://127.0.0.1:3000');

      this.ws.on('open', () => {
        console.log('✅ Conectado al dashboard');
        resolve();
      });

      this.ws.on('error', (error) => {
        console.error('❌ Error de conexión:', error);
        reject(error);
      });

      this.ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          console.log('📨 Mensaje recibido:', message.type);

          if (message.type === 'dashboard_connected') {
            console.log('📊 Datos actuales:', {
              total: message.total,
              active: message.active,
              attending: message.attending,
              activeEmergencies: message.activeEmergencies?.length || 0
            });

            // Mostrar las emergencias activas
            if (message.activeEmergencies && message.activeEmergencies.length > 0) {
              console.log('🚨 Emergencias activas:');
              message.activeEmergencies.forEach((emergency, index) => {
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
      this.ws.send(JSON.stringify({
        type: 'request_initial_data',
        timestamp: new Date().toISOString()
      }));

      console.log('📤 Solicitando datos iniciales...');

      // Esperar un poco
      await this.delay(2000);

      console.log('✅ Recarga completada - revisa los logs del servidor');

    } catch (error) {
      console.error('❌ Error en la recarga:', error);
    } finally {
      if (this.ws) {
        this.ws.close();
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
