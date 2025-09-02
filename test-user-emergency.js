const WebSocket = require('ws');

class EmergencyTestWithUserData {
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
    console.log('\n🚨 INICIANDO PRUEBA CON DATOS DE USUARIO');
    console.log('==========================================');
    
    setTimeout(() => {
      this.simulateEmergencyWithUserData();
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

  simulateEmergencyWithUserData() {
    console.log('\n🚨 Simulando emergencia con datos de usuario...');
    
    const emergencyData = {
      type: 'emergency_activated',
      emergencyId: `test_user_${Date.now()}`,
      triggerType: 'botón de pánico',
      userProfile: {
        name: 'Juan Carlos',
        lastName: 'Pérez González',
        phone: '+595 981 123 456',
        email: 'juan.perez@email.com',
        nationalId: '12345678',
        dateOfBirth: '1985-03-15',
        isVerified: true,
        verificationMethod: 'paraguay_identity_app',
        verifiedAt: '2024-01-15T10:30:00.000Z',
        lastUpdated: new Date().toISOString(),
        fullName: 'Juan Carlos Pérez González'
      },
      location: {
        latitude: 19.4326,
        longitude: -99.1332,
        accuracy: 10,
        address: 'Av. España 123, Asunción, Paraguay'
      },
      contacts: [
        {
          name: 'María Pérez',
          phone: '+595 981 654 321',
          relationship: 'Esposa'
        },
        {
          name: 'Dr. Carlos López',
          phone: '+595 981 555 123',
          relationship: 'Médico de Cabecera'
        }
      ],
      timestamp: new Date().toISOString()
    };
    
    this.ws.send(JSON.stringify(emergencyData));
    console.log('✅ Emergencia con datos de usuario enviada');
    console.log('👤 Usuario:', emergencyData.userProfile.fullName);
    console.log('📱 Teléfono:', emergencyData.userProfile.phone);
    console.log('🆔 Cédula:', emergencyData.userProfile.nationalId);
    console.log('✅ Verificado:', emergencyData.userProfile.isVerified ? 'Sí' : 'No');
  }

  simulateLocationUpdate() {
    console.log('\n📍 Simulando actualización de ubicación...');
    
    const locationData = {
      type: 'location_update',
      emergencyId: `test_user_${Date.now()}`,
      location: {
        latitude: 19.4327,
        longitude: -99.1333,
        accuracy: 5,
        address: 'Nueva ubicación en Asunción, Paraguay'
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
      emergencyId: `test_user_${Date.now()}`,
      notes: 'Emergencia resuelta exitosamente por el equipo de respuesta. Usuario asistido correctamente.',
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
const simulator = new EmergencyTestWithUserData();
simulator.connect();

console.log('\n📋 INSTRUCCIONES PARA LA PRUEBA CON DATOS DE USUARIO:');
console.log('=====================================================');
console.log('1. Asegúrate de que el servidor esté ejecutándose en puerto 3001');
console.log('2. Abre el dashboard en http://localhost:3002');
console.log('3. Permite las notificaciones del navegador cuando se solicite');
console.log('4. Observa las notificaciones que aparecen con datos del usuario');
console.log('5. Usa el botón "Ver Detalles" para ver la información completa del usuario');
console.log('6. Verifica que se muestren: nombre, teléfono, cédula, estado de verificación');
console.log('\n⏰ La prueba se ejecutará automáticamente en 3 segundos...\n');
