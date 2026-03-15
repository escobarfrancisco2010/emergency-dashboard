const { io } = require('socket.io-client');

class TwoEmergencyTest {
  constructor() {
    this.serverUrl = 'http://localhost:3001/mobile';
    this.socket = null;
    this.isConnected = false;
  }

  connect() {
    return new Promise((resolve, reject) => {
      console.log('🔌 Conectando a:', this.serverUrl);
      this.socket = io(this.serverUrl, {
        transports: ['websocket', 'polling']
      });

      this.socket.on('connect', () => {
        console.log('✅ App móvil conectada via Socket.io');
        this.isConnected = true;
        resolve();
      });

      this.socket.on('message', (data) => {
        console.log('📨 Mensaje desde servidor:', data.type);
      });

      this.socket.on('connect_error', (error) => {
        console.error('❌ Error de conexión:', error.message);
        reject(error);
      });
    });
  }

  async createEmergencies() {
    const emergencies = [
      {
        name: 'Simulacro Alfa',
        phone: '+595991000001',
        lat: -25.2637,
        lng: -57.5759,
        trigger: 'panic_button'
      },
      {
        name: 'Simulacro Beta',
        phone: '+595991000002',
        lat: -25.2808,
        lng: -57.6311,
        trigger: 'fall_detection'
      }
    ];

    for (let i = 0; i < emergencies.length; i++) {
      const e = emergencies[i];
      const data = {
        type: 'emergency_activated',
        emergencyId: `test_dual_${Date.now()}_${i}`,
        triggerType: e.trigger,
        userProfile: {
          name: e.name,
          phone: e.phone,
          email: `${e.name.toLowerCase().replace(' ', '_')}@test.com`
        },
        location: {
          latitude: e.lat,
          longitude: e.lng,
          accuracy: 10
        },
        timestamp: new Date().toISOString()
      };

      this.socket.emit('message', data);
      console.log(`🚀 Emergencia enviada: ${e.name}`);
      await new Promise(r => setTimeout(r, 1500));
    }
  }

  disconnect() {
    if (this.socket) this.socket.disconnect();
    console.log('🔌 Desconectado');
  }
}

async function run() {
  const test = new TwoEmergencyTest();
  try {
    await test.connect();
    await test.createEmergencies();
    console.log('\n✨ Circuito de 2 emergencias finalizado exitosamente.');
  } catch (e) {
    console.error('❌ Error en el test:', e.message);
  } finally {
    setTimeout(() => {
      test.disconnect();
      process.exit(0);
    }, 3000);
  }
}

run();
