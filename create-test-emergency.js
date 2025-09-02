const WebSocket = require('ws');

class EmergencyTest {
  constructor() {
    this.ws = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket('ws://localhost:3001/mobile');
      
      this.ws.on('open', () => {
        console.log('✅ App móvil conectada');
        resolve();
      });
      
      this.ws.on('message', (data) => {
        const message = JSON.parse(data);
        console.log('📨 Mensaje recibido:', message.type);
      });
      
      this.ws.on('error', (error) => {
        console.error('❌ Error de conexión:', error);
        reject(error);
      });
    });
  }

  async createTestEmergency() {
    console.log('🚨 Creando emergencia de prueba...');
    
    const emergencyData = {
      type: 'emergency_activated',
      emergencyId: `test_${Date.now()}`,
      triggerType: 'test_button',
      userProfile: {
        name: 'Usuario de Prueba',
        phone: '+595991234567',
        email: 'test@example.com'
      },
      location: {
        latitude: -25.2637,
        longitude: -57.5759,
        accuracy: 10,
        address: {
          street: 'Calle Test 123',
          neighborhood: 'Barrio Test',
          city: 'Asunción',
          state: 'Central',
          country: 'Paraguay',
          postalCode: '1001',
          fullAddress: 'Calle Test 123, Barrio Test, Asunción, Paraguay'
        }
      },
      contacts: [
        {
          name: 'Contacto de Emergencia',
          phone: '+595991234568',
          relationship: 'Familiar'
        }
      ],
      timestamp: new Date().toISOString()
    };
    
    this.ws.send(JSON.stringify(emergencyData));
    console.log('✅ Emergencia de prueba enviada');
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      console.log('🔌 App móvil desconectada');
    }
  }
}

// Ejecutar prueba
const test = new EmergencyTest();

async function runTest() {
  try {
    await test.connect();
    await test.delay(1000);
    await test.createTestEmergency();
    await test.delay(2000);
    console.log('✅ Emergencia de prueba creada exitosamente');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    test.disconnect();
  }
}

runTest();
