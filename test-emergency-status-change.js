const WebSocket = require('ws');

class EmergencyStatusTest {
  constructor() {
    this.ws = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      console.log('🔌 Conectando al dashboard...');
      this.ws = new WebSocket('ws://192.168.100.22:3000');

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
            console.log('📊 Datos iniciales:', {
              total: message.total,
              active: message.active,
              attending: message.attending,
              activeEmergencies: message.activeEmergencies?.length || 0
            });
          }

          if (message.type === 'emergency_attended') {
            console.log('🔄 Emergencia atendida:', {
              emergencyId: message.emergency?.id,
              status: message.emergency?.status,
              total: message.total,
              active: message.active,
              attending: message.attending
            });
          }
        } catch (error) {
          console.error('❌ Error procesando mensaje:', error);
        }
      });
    });
  }

  async testEmergencyStatusChange() {
    try {
      await this.connect();

      // Solicitar datos iniciales
      this.ws.send(JSON.stringify({
        type: 'request_initial_data',
        timestamp: new Date().toISOString()
      }));

      console.log('📤 Solicitando datos iniciales...');

      // Esperar un poco
      await this.delay(2000);

      // Simular cambio de estado de emergencia
      console.log('🔄 Cambiando estado de emergencia...');
      this.ws.send(JSON.stringify({
        type: 'emergency_attend',
        emergencyId: 'emergency_001',
        notes: 'Test de cambio de estado',
        operator: 'Test Operator',
        timestamp: new Date().toISOString()
      }));

      // Esperar respuesta
      await this.delay(3000);

      console.log('✅ Prueba completada');

    } catch (error) {
      console.error('❌ Error en la prueba:', error);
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

// Ejecutar la prueba
async function runTest() {
  console.log('🚀 Iniciando prueba de cambio de estado de emergencia...\n');

  const test = new EmergencyStatusTest();
  await test.testEmergencyStatusChange();
}

runTest().catch(console.error);
