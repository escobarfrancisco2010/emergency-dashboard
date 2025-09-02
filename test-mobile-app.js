/**
 * Script de Prueba para Simular la App Móvil
 * Envía emergencias de prueba al dashboard
 */

const WebSocket = require('ws');

class TestMobileApp {
  constructor() {
    this.serverUrl = 'ws://192.168.100.22:3000/mobile'; // IP local del servidor
    this.ws = null;
    this.isConnected = false;
    this.emergencyId = null;
  }

  connect() {
    console.log('🔌 Conectando app móvil de prueba...');
    
    try {
      this.ws = new WebSocket(this.serverUrl);
      
      this.ws.onopen = () => {
        console.log('✅ App móvil conectada al dashboard');
        this.isConnected = true;
        this.startTestSequence();
      };
      
      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log('📨 Mensaje recibido del dashboard:', data.type);
        } catch (error) {
          console.error('Error procesando mensaje:', error);
        }
      };
      
      this.ws.onclose = () => {
        console.log('🔌 App móvil desconectada');
        this.isConnected = false;
      };
      
      this.ws.onerror = (error) => {
        console.error('Error en conexión:', error);
        this.isConnected = false;
      };
      
    } catch (error) {
      console.error('Error conectando:', error);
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

    const emergencyData = {
      type: 'emergency_activated',
      triggerType: 'test_manual',
      userProfile: {
        name: 'Usuario de Prueba',
        phone: '+1234567890'
      },
      location: {
        latitude: 40.7128 + (Math.random() - 0.5) * 0.01,
        longitude: -74.0060 + (Math.random() - 0.5) * 0.01,
        accuracy: 10 + Math.random() * 20
      },
      contacts: [
        { name: 'Contacto 1', phone: '+1234567891' },
        { name: 'Contacto 2', phone: '+1234567892' }
      ],
      timestamp: new Date().toISOString()
    };

    try {
      this.ws.send(JSON.stringify(emergencyData));
      this.emergencyId = `emergency_${Date.now()}`;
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
        latitude: 40.7128 + (Math.random() - 0.5) * 0.01,
        longitude: -74.0060 + (Math.random() - 0.5) * 0.01,
        accuracy: 5 + Math.random() * 15
      },
      timestamp: new Date().toISOString()
    };

    try {
      this.ws.send(JSON.stringify(locationData));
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
      this.ws.send(JSON.stringify(resolveData));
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
      this.ws.send(JSON.stringify(cancelData));
      console.log('❌ Emergencia cancelada:', this.emergencyId);
      this.emergencyId = null;
    } catch (error) {
      console.error('Error cancelando emergencia:', error);
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
    }
    console.log('🔌 App móvil de prueba desconectada');
  }
}

// Ejecutar prueba
  console.log('🧪 Iniciando App Móvil de Prueba...');
  console.log('📱 Conectando a: ws://192.168.100.22:3000/mobile\n');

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

