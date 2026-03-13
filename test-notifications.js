const WebSocket = require('ws');

class EmergencyTestSimulator {
  constructor() {
    this.ws = null;
    this.isConnected = false;
  }

  connect() {
    console.log('🧪 Conectando al servidor de emergencias...');
    
    this.ws = new WebSocket('ws://localhost:3001/mobile');
    
    this.ws.on('open', () => {
      console.log('✅ Conectado al servidor');
      this.isConnected = true;
      this.startTestSequence();
    });
    
    this.ws.on('message', (data) => {
      const message = JSON.parse(data.toString());
      console.log('📨 Mensaje recibido:', message.type);
    });
    
    this.ws.on('close', () => {
      console.log('🔌 Conexión cerrada');
      this.isConnected = false;
    });
    
    this.ws.on('error', (error) => {
      console.error('❌ Error de conexión:', error.message);
    });
  }

  startTestSequence() {
    console.log('\n🚨 INICIANDO SECUENCIA DE PRUEBA DE NOTIFICACIONES');
    console.log('================================================');
    
    setTimeout(() => {
      this.simulateEmergencyActivated();
    }, 1000);
    
    setTimeout(() => {
      this.simulateLocationUpdate();
    }, 5000);
    
    setTimeout(() => {
      this.simulateEmergencyResolved();
    }, 10000);
    
    setTimeout(() => {
      this.disconnect();
    }, 15000);
  }

  simulateEmergencyActivated() {
    console.log('\n🚨 Simulando activación de emergencia...');
    
    const emergencyData = {
      type: 'emergency_activated',
      emergencyId: `test_${Date.now()}`,
      triggerType: 'botón de pánico',
      userProfile: {
        name: 'Usuario de Prueba',
        phone: '+1234567890',
        email: 'test@example.com'
      },
      location: {
        latitude: 19.4326,
        longitude: -99.1332,
        accuracy: 10,
        address: 'Ciudad de México, México'
      },
      contacts: [
        {
          name: 'Contacto de Emergencia 1',
          phone: '+1234567891',
          relationship: 'Familiar'
        },
        {
          name: 'Contacto de Emergencia 2',
          phone: '+1234567892',
          relationship: 'Amigo'
        }
      ],
      timestamp: new Date().toISOString()
    };
    
    this.ws.send(JSON.stringify(emergencyData));
    console.log('✅ Emergencia activada enviada');
  }

  simulateLocationUpdate() {
    console.log('\n📍 Simulando actualización de ubicación...');
    
    const locationData = {
      type: 'location_update',
      emergencyId: `test_${Date.now()}`,
      location: {
        latitude: 19.4327,
        longitude: -99.1333,
        accuracy: 5,
        address: 'Nueva ubicación en Ciudad de México'
      },
      timestamp: new Date().toISOString()
    };
    
    this.ws.send(JSON.stringify(locationData));
    console.log('✅ Actualización de ubicación enviada');
  }

  simulateEmergencyResolved() {
    console.log('\n✅ Simulando resolución de emergencia...');
    
    const resolvedData = {
      type: 'emergency_resolved',
      emergencyId: `test_${Date.now()}`,
      notes: 'Emergencia resuelta exitosamente por el equipo de respuesta',
      timestamp: new Date().toISOString()
    };
    
    this.ws.send(JSON.stringify(resolvedData));
    console.log('✅ Resolución de emergencia enviada');
  }

  disconnect() {
    console.log('\n🔌 Desconectando del servidor...');
    if (this.ws) {
      this.ws.close();
    }
    console.log('✅ Prueba completada');
    process.exit(0);
  }
}

// Ejecutar la prueba
const simulator = new EmergencyTestSimulator();
simulator.connect();

console.log('\n📋 INSTRUCCIONES PARA LA PRUEBA:');
console.log('==================================');
console.log('1. Asegúrate de que el servidor esté ejecutándose en puerto 3001');
console.log('2. Abre el dashboard en http://localhost:3002');
console.log('3. Permite las notificaciones del navegador cuando se solicite');
console.log('4. Observa las notificaciones que aparecen');
console.log('5. Usa el botón "Ver Detalles" para ver la información completa');
console.log('\n⏰ La prueba se ejecutará automáticamente en 3 segundos...\n');
