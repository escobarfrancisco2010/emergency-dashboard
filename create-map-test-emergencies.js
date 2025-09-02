const WebSocket = require('ws');

class MapEmergencyTest {
  constructor() {
    this.ws = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket('ws://localhost:3001/mobile');
      
      this.ws.on('open', () => {
        console.log('✅ App móvil conectada para pruebas de mapa');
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

  async createEmergenciesWithLocation() {
    console.log('🗺️ Creando emergencias con ubicación para pruebas del mapa...');
    
    const emergencies = [
      {
        location: {
          latitude: -25.2637,
          longitude: -57.5759,
          accuracy: 10,
          address: {
            street: 'Palma 468',
            neighborhood: 'Centro',
            city: 'Asunción',
            state: 'Central',
            country: 'Paraguay',
            postalCode: '1001',
            fullAddress: 'Palma 468, Centro, Asunción, Paraguay'
          }
        },
        userProfile: {
          name: 'María González',
          phone: '+595991234567',
          email: 'maria@example.com'
        },
        triggerType: 'panic_button',
        status: 'active'
      },
      {
        location: {
          latitude: -25.2808,
          longitude: -57.6311,
          accuracy: 15,
          address: {
            street: 'Av. Mariscal López 1234',
            neighborhood: 'Villa Morra',
            city: 'Asunción',
            state: 'Central',
            country: 'Paraguay',
            postalCode: '1209',
            fullAddress: 'Av. Mariscal López 1234, Villa Morra, Asunción, Paraguay'
          }
        },
        userProfile: {
          name: 'Carlos Rodríguez',
          phone: '+595991234568',
          email: 'carlos@example.com'
        },
        triggerType: 'fall_detection',
        status: 'attending'
      },
      {
        location: {
          latitude: -25.2441,
          longitude: -57.5544,
          accuracy: 8,
          address: {
            street: 'Av. España 890',
            neighborhood: 'Recoleta',
            city: 'Asunción',
            state: 'Central',
            country: 'Paraguay',
            postalCode: '1403',
            fullAddress: 'Av. España 890, Recoleta, Asunción, Paraguay'
          }
        },
        userProfile: {
          name: 'Ana Martínez',
          phone: '+595991234569',
          email: 'ana@example.com'
        },
        triggerType: 'manual_alert',
        status: 'resolved'
      },
      {
        location: {
          latitude: -25.2975,
          longitude: -57.6072,
          accuracy: 12,
          address: {
            street: 'Av. Aviadores del Chaco 567',
            neighborhood: 'Sajonia',
            city: 'Asunción',
            state: 'Central',
            country: 'Paraguay',
            postalCode: '1234',
            fullAddress: 'Av. Aviadores del Chaco 567, Sajonia, Asunción, Paraguay'
          }
        },
        userProfile: {
          name: 'Luis Pérez',
          phone: '+595991234570',
          email: 'luis@example.com'
        },
        triggerType: 'emergency_contact',
        status: 'active'
      },
      {
        location: {
          latitude: -25.2333,
          longitude: -57.5444,
          accuracy: 20,
          address: {
            street: 'Mcal. Estigarribia 345',
            neighborhood: 'Las Mercedes',
            city: 'Asunción',
            state: 'Central',
            country: 'Paraguay',
            postalCode: '1501',
            fullAddress: 'Mcal. Estigarribia 345, Las Mercedes, Asunción, Paraguay'
          }
        },
        userProfile: {
          name: 'Carmen Silva',
          phone: '+595991234571',
          email: 'carmen@example.com'
        },
        triggerType: 'panic_button',
        status: 'cancelled'
      }
    ];

    for (let i = 0; i < emergencies.length; i++) {
      const emergency = emergencies[i];
      const emergencyData = {
        type: 'emergency_activated',
        emergencyId: `map_test_${Date.now()}_${i}`,
        triggerType: emergency.triggerType,
        userProfile: emergency.userProfile,
        location: emergency.location,
        contacts: [
          {
            name: 'Contacto de Emergencia',
            phone: '+595991234999',
            relationship: 'Familiar'
          }
        ],
        timestamp: new Date().toISOString()
      };
      
      this.ws.send(JSON.stringify(emergencyData));
      console.log(`✅ Emergencia ${i + 1}/5 creada: ${emergency.userProfile.name} en ${emergency.location.address.neighborhood}`);
      
      // Esperar un poco entre cada emergencia
      await this.delay(500);
    }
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
const test = new MapEmergencyTest();

async function runMapTest() {
  try {
    await test.connect();
    await test.delay(1000);
    await test.createEmergenciesWithLocation();
    await test.delay(2000);
    console.log('');
    console.log('🗺️ ¡EMERGENCIAS DE PRUEBA CREADAS PARA EL MAPA!');
    console.log('');
    console.log('📍 Ubicaciones creadas:');
    console.log('1. Centro - Palma 468 (ACTIVA)');
    console.log('2. Villa Morra - Av. Mariscal López (EN ATENCIÓN)');
    console.log('3. Recoleta - Av. España (RESUELTA)');
    console.log('4. Sajonia - Av. Aviadores del Chaco (ACTIVA)');
    console.log('5. Las Mercedes - Mcal. Estigarribia (CANCELADA)');
    console.log('');
    console.log('🎯 Para probar el mapa:');
    console.log('1. Abre http://localhost:3000');
    console.log('2. Inicia sesión (admin/admin123)');
    console.log('3. Haz clic en "🗺️ Mapa en Tiempo Real"');
    console.log('4. Verás las emergencias distribuidas por Asunción');
    console.log('5. Haz clic en los marcadores para ver detalles');
    console.log('');
    console.log('✨ ¡El mapa debería mostrar todas las ubicaciones!');
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    test.disconnect();
  }
}

runMapTest();
