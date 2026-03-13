const { io } = require('socket.io-client');

class TestMobileApp {
  constructor() {
    this.serverUrl = 'http://localhost:3001/mobile'; // URL del servidor con namespace
    this.socket = null;
    this.isConnected = false;
    this.emergencyId = null;
  }

  connect() {
    console.log('🔌 Conectando app móvil de prueba a:', this.serverUrl);

    try {
      this.socket = io(this.serverUrl, {
        transports: ['websocket', 'polling']
      });

      this.socket.on('connect', () => {
        console.log('✅ App móvil conectada al dashboard via Socket.io');
        this.isConnected = true;
        this.startTestSequence();
      });

      this.socket.on('message', (data) => {
        console.log('📨 Mensaje recibido del dashboard:', data.type);
      });

      this.socket.on('disconnect', () => {
        console.log('🔌 App móvil desconectada');
        this.isConnected = false;
      });

      this.socket.on('connect_error', (error) => {
        console.error('Error en conexión:', error.message);
        this.isConnected = false;
      });

    } catch (error) {
      console.error('Error inicializando Socket.io:', error);
    }
  }

  startTestSequence() {
    console.log('\n🚀 Iniciando secuencia de pruebas...\n');

    // Simular activación de emergencia
    setTimeout(() => {
      this.simulateEmergencyActivated();
    }, 2000);

    // Simular actualización de ubicación
    setTimeout(() => {
      this.simulateLocationUpdate();
    }, 5000);

    // Simular resolución de emergencia
    setTimeout(() => {
      this.simulateEmergencyResolved();
    }, 10000);

    // Simular nueva emergencia
    setTimeout(() => {
      this.simulateEmergencyActivated();
    }, 15000);

    // Simular cancelación
    setTimeout(() => {
      this.simulateEmergencyCancelled();
    }, 20000);
  }

  simulateEmergencyActivated() {
    if (!this.isConnected) {
      console.log('⚠️ No conectado, saltando prueba');
      return;
    }

    this.emergencyId = `emergency_${Date.now()}`;
    const emergencyData = {
      type: 'emergency_activated',
      emergencyId: this.emergencyId,
      triggerType: 'test_manual',
      userProfile: {
        fullName: 'Usuario de Prueba',
        phone: '+1234567890'
      },
      location: {
        latitude: -25.2867 + (Math.random() - 0.5) * 0.01,
        longitude: -57.6470 + (Math.random() - 0.5) * 0.01,
        accuracy: 10 + Math.random() * 20
      },
      contacts: [
        { name: 'Contacto 1', phone: '+1234567891' },
        { name: 'Contacto 2', phone: '+1234567892' }
      ],
      timestamp: new Date().toISOString()
    };

    try {
      this.socket.emit('message', emergencyData);
      console.log('🚨 Emergencia de prueba enviada:', this.emergencyId);
    } catch (error) {
      console.error('Error enviando emergencia:', error);
    }
  }

  simulateLocationUpdate() {
    if (!this.isConnected || !this.emergencyId) {
      console.log('⚠️ No hay emergencia activa para actualizar ubicación');
      return;
    }

    const locationData = {
      type: 'location_update',
      emergencyId: this.emergencyId,
      location: {
        latitude: -25.2867 + (Math.random() - 0.5) * 0.01,
        longitude: -57.6470 + (Math.random() - 0.5) * 0.01,
        accuracy: 5 + Math.random() * 15
      },
      timestamp: new Date().toISOString()
    };

    try {
      this.socket.emit('message', locationData);
      console.log('📍 Ubicación actualizada en emergencia:', this.emergencyId);
    } catch (error) {
      console.error('Error actualizando ubicación:', error);
    }
  }

  simulateEmergencyResolved() {
    if (!this.isConnected || !this.emergencyId) {
      console.log('⚠️ No hay emergencia activa para resolver');
      return;
    }

    const resolveData = {
      type: 'emergency_resolved',
      emergencyId: this.emergencyId,
      notes: 'Resuelta por script de prueba',
      timestamp: new Date().toISOString()
    };

    try {
      this.socket.emit('message', resolveData);
      console.log('✅ Emergencia resuelta:', this.emergencyId);
      this.emergencyId = null;
    } catch (error) {
      console.error('Error resolviendo emergencia:', error);
    }
  }

  simulateEmergencyCancelled() {
    if (!this.isConnected || !this.emergencyId) {
      console.log('⚠️ No hay emergencia activa para cancelar');
      return;
    }

    const cancelData = {
      type: 'emergency_cancelled',
      emergencyId: this.emergencyId,
      reason: 'Cancelada por script de prueba',
      timestamp: new Date().toISOString()
    };

    try {
      this.socket.emit('message', cancelData);
      console.log('❌ Emergencia cancelada:', this.emergencyId);
      this.emergencyId = null;
    } catch (error) {
      console.error('Error cancelando emergencia:', error);
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
    }
    console.log('🔌 App móvil de prueba desconectada');
  }
}

// Ejecutar prueba
console.log('🧪 Iniciando App Móvil de Prueba...');
console.log('📱 Conectando a: http://localhost:3001/mobile\n');

const testApp = new TestMobileApp();
testApp.connect();

// Manejar cierre del script
process.on('SIGINT', () => {
  console.log('\n\n🛑 Deteniendo app móvil de prueba...');
  testApp.disconnect();
  process.exit(0);
});

// Auto-cerrar después de 25 segundos
setTimeout(() => {
  console.log('\n⏰ Tiempo de prueba completado');
  testApp.disconnect();
  process.exit(0);
}, 25000);
