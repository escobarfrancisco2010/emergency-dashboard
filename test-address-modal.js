const WebSocket = require('ws');

console.log('🔧 PRUEBA DE MODAL CON DIRECCIÓN');
console.log('=================================');
console.log('');
console.log('📋 INSTRUCCIONES:');
console.log('1. Asegúrate de que el servidor esté ejecutándose en puerto 3001');
console.log('2. Abrir el dashboard en http://localhost:3002');
console.log('3. Ejecutar este script para enviar una emergencia con datos de dirección');
console.log('4. Hacer clic en "Ver Detalles" en el dashboard');
console.log('5. Verificar que la dirección se muestre correctamente');
console.log('');
console.log('✅ CAMBIOS IMPLEMENTADOS:');
console.log('• Manejo de dirección como objeto vs string');
console.log('• Visualización organizada de componentes de dirección');
console.log('• Fallback para direcciones en formato string');
console.log('');
console.log('🎯 ESTRUCTURA DE DIRECCIÓN:');
console.log('• fullAddress: Dirección completa');
console.log('• street: Calle y número');
console.log('• neighborhood: Barrio');
console.log('• city: Ciudad');
console.log('• state: Estado/Provincia');
console.log('• country: País');
console.log('• postalCode: Código postal');
console.log('');
console.log('🚀 Enviando emergencia de prueba...');

class EmergencyTestWithAddress {
  constructor() {
    this.ws = null;
    this.serverUrl = 'ws://localhost:3001/mobile';
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.serverUrl);

      this.ws.on('open', () => {
        console.log('✅ Conectado al servidor WebSocket');
        resolve();
      });

      this.ws.on('error', (error) => {
        console.error('❌ Error de conexión:', error.message);
        reject(error);
      });

      this.ws.on('close', () => {
        console.log('🔌 Conexión cerrada');
      });
    });
  }

  async startTestSequence() {
    try {
      await this.connect();
      
      console.log('📤 Enviando emergencia con datos de dirección...');
      await this.simulateEmergencyWithAddress();
      
      setTimeout(() => {
        console.log('📤 Enviando actualización de ubicación...');
        this.simulateLocationUpdate();
      }, 2000);
      
      setTimeout(() => {
        console.log('📤 Resolviendo emergencia...');
        this.simulateEmergencyResolved();
      }, 5000);
      
      setTimeout(() => {
        this.disconnect();
      }, 7000);
      
    } catch (error) {
      console.error('❌ Error en la secuencia de prueba:', error);
    }
  }

  simulateEmergencyWithAddress() {
    const emergencyData = {
      type: 'emergency_activated',
      emergencyId: `PANIC-${Date.now()}-address-test`,
      triggerType: 'botón_pánico',
      userProfile: {
        name: 'Juan Carlos',
        lastName: 'González',
        phone: '+595991234567',
        email: 'juan.gonzalez@email.com',
        nationalId: '12345678',
        isVerified: true,
        verificationMethod: 'sms'
      },
      location: {
        latitude: -25.2637,
        longitude: -57.5759,
        accuracy: 15,
        address: {
          fullAddress: 'Av. España 1234, Barrio San Roque, Asunción, Paraguay',
          street: 'Av. España 1234',
          neighborhood: 'San Roque',
          city: 'Asunción',
          state: 'Central',
          country: 'Paraguay',
          postalCode: '1001'
        }
      },
      contacts: [
        {
          name: 'María González',
          phone: '+595991234568',
          relationship: 'Esposa'
        },
        {
          name: 'Dr. Carlos López',
          phone: '+595991234569',
          relationship: 'Médico'
        }
      ],
      timestamp: new Date().toISOString()
    };

    this.ws.send(JSON.stringify(emergencyData));
    console.log('✅ Emergencia enviada con datos de dirección completos');
  }

  simulateLocationUpdate() {
    const locationData = {
      type: 'location_update',
      emergencyId: `PANIC-${Date.now()}-address-test`,
      location: {
        latitude: -25.2640,
        longitude: -57.5762,
        accuracy: 12,
        address: {
          fullAddress: 'Av. España 1236, Barrio San Roque, Asunción, Paraguay',
          street: 'Av. España 1236',
          neighborhood: 'San Roque',
          city: 'Asunción',
          state: 'Central',
          country: 'Paraguay',
          postalCode: '1001'
        }
      },
      timestamp: new Date().toISOString()
    };

    this.ws.send(JSON.stringify(locationData));
    console.log('✅ Actualización de ubicación enviada');
  }

  simulateEmergencyResolved() {
    const resolvedData = {
      type: 'emergency_resolved',
      emergencyId: `PANIC-${Date.now()}-address-test`,
      notes: 'Emergencia resuelta exitosamente. El paciente fue atendido en el lugar.',
      timestamp: new Date().toISOString()
    };

    this.ws.send(JSON.stringify(resolvedData));
    console.log('✅ Emergencia marcada como resuelta');
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      console.log('🔌 Desconectado del servidor');
    }
  }
}

// Ejecutar la prueba
const test = new EmergencyTestWithAddress();
test.startTestSequence();
