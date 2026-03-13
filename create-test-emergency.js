const { io } = require('socket.io-client');

class EmergencyTest {
  constructor() {
    this.socket = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.socket = io('http://localhost:3001/mobile', {
        transports: ['websocket', 'polling']
      });

      this.socket.on('connect', () => {
        console.log('✅ App móvil conectada via Socket.io');
        resolve();
      });

      this.socket.on('message', (data) => {
        console.log('📨 Mensaje recibido:', data.type);
      });

      this.socket.on('connect_error', (error) => {
        console.error('❌ Error de conexión:', error.message);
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
        fullName: 'Usuario de Prueba',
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

    this.socket.emit('message', emergencyData);
    console.log('✅ Emergencia de prueba enviada');
  }

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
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
