const WebSocket = require('ws');

console.log('🗺️ CREANDO EMERGENCIA DE PRUEBA PARA EL MAPA');
console.log('============================================');

// Crear una emergencia simple con ubicación
const ws = new WebSocket('ws://localhost:3001/mobile');

ws.on('open', () => {
  console.log('✅ Conectado al servidor');
  
  const emergencyData = {
    type: 'emergency_activated',
    emergencyId: `map_test_${Date.now()}`,
    triggerType: 'panic_button',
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
        street: 'Palma 468',
        neighborhood: 'Centro',
        city: 'Asunción',
        state: 'Central',
        country: 'Paraguay',
        postalCode: '1001',
        fullAddress: 'Palma 468, Centro, Asunción, Paraguay'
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
  
  ws.send(JSON.stringify(emergencyData));
  console.log('📍 Emergencia creada en Centro de Asunción');
  console.log('📊 Coordenadas: -25.2637, -57.5759');
  console.log('');
  console.log('🎯 Para ver en el mapa:');
  console.log('1. Abre http://localhost:3000');
  console.log('2. Inicia sesión (admin/admin123)');
  console.log('3. Haz clic en "🗺️ Mapa en Tiempo Real"');
  console.log('4. Verás la emergencia en el mapa de Asunción');
  
  setTimeout(() => {
    ws.close();
    console.log('✅ Emergencia de prueba creada exitosamente');
  }, 1000);
});

ws.on('error', (error) => {
  console.error('❌ Error:', error.message);
  console.log('⚠️ Asegúrate de que el servidor esté ejecutándose en puerto 3001');
});
