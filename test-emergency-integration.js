#!/usr/bin/env node

/**
 * Script de prueba completa para verificar la integración entre app móvil y dashboard
 * Simula el envío de una emergencia desde la app móvil
 */

const WebSocket = require('ws');

console.log('🚨 TEST DE INTEGRACIÓN COMPLETA');
console.log('================================');
console.log('Este script simula una emergencia desde la app móvil');
console.log('');

// Función para simular la app móvil enviando una emergencia
function simulateMobileApp() {
  console.log('📱 SIMULANDO APP MÓVIL...');

  // Datos de ejemplo para la emergencia
  const testEmergency = {
    type: 'emergency_activated',
    emergencyId: `TEST_${Date.now()}`,
    triggerType: 'manual',
    userProfile: {
      name: 'Usuario de Prueba',
      medicalInfo: 'Tipo de sangre: O+, Alergias: Ninguna'
    },
    location: {
      latitude: -25.2637,
      longitude: -57.5759,
      accuracy: 10,
      address: 'Asunción, Paraguay'
    },
    contacts: [
      {
        id: '1',
        name: 'Contacto de Emergencia',
        phoneNumber: '+595981123456',
        isEmergencyContact: true
      }
    ],
    timestamp: new Date().toISOString()
  };

  // Conectar como app móvil
  const mobileWs = new WebSocket('ws://localhost:3000/mobile');

  mobileWs.on('open', () => {
    console.log('📱 App móvil conectada exitosamente');

    // Enviar la emergencia
    console.log('🚨 Enviando emergencia de prueba...');
    mobileWs.send(JSON.stringify(testEmergency));

    console.log('✅ Emergencia enviada:', testEmergency.emergencyId);
  });

  mobileWs.on('message', (data) => {
    const message = JSON.parse(data.toString());
    console.log('📱 Respuesta del servidor:', message);
  });

  mobileWs.on('error', (error) => {
    console.error('❌ Error en app móvil:', error.message);
  });

  return mobileWs;
}

// Función para simular el dashboard recibiendo la emergencia
function simulateDashboard() {
  console.log('🖥️  SIMULANDO DASHBOARD...');

  const dashboardWs = new WebSocket('ws://localhost:3000/dashboard');

  dashboardWs.on('open', () => {
    console.log('🖥️  Dashboard conectado exitosamente');

    // Solicitar datos iniciales
    setTimeout(() => {
      dashboardWs.send(JSON.stringify({
        type: 'request_initial_data',
        timestamp: new Date().toISOString()
      }));
    }, 500);
  });

  dashboardWs.on('message', (data) => {
    const message = JSON.parse(data.toString());

    if (message.type === 'emergency_activated') {
      console.log('🔔 ¡EMERGENCIA RECIBIDA EN DASHBOARD!');
      console.log('📋 Detalles:', {
        emergencyId: message.emergency.emergencyId,
        status: message.emergency.status,
        triggerType: message.emergency.triggerType,
        location: message.emergency.location ? '✅' : '❌',
        contacts: message.emergency.contacts?.length || 0,
        totalEmergencies: message.total,
        activeEmergencies: message.active
      });

      console.log('');
      console.log('🎉 ¡TEST EXITOSO!');
      console.log('La comunicación entre app móvil y dashboard funciona correctamente.');
      console.log('');
      console.log('📱 Próximos pasos:');
      console.log('1. Abre el dashboard web en http://localhost:3000');
      console.log('2. Abre la app móvil');
      console.log('3. Activa una emergencia real');
      console.log('4. Verifica que aparezca en el dashboard');

      // Cerrar conexiones después de un delay
      setTimeout(() => {
        dashboardWs.close();
        mobileWs.close();
        console.log('🔌 Conexiones cerradas');
      }, 2000);

    } else if (message.type === 'dashboard_connected') {
      console.log('📊 Dashboard recibió datos iniciales:', {
        activeEmergencies: message.activeEmergencies?.length || 0,
        total: message.total,
        active: message.active
      });
    }
  });

  dashboardWs.on('error', (error) => {
    console.error('❌ Error en dashboard:', error.message);
  });

  return dashboardWs;
}

// Ejecutar el test
console.log('🧪 INICIANDO TEST DE INTEGRACIÓN...');
console.log('');

// Iniciar simulaciones
let mobileWs, dashboardWs;

try {
  // Esperar un poco para que el servidor esté listo
  setTimeout(() => {
    mobileWs = simulateMobileApp();

    setTimeout(() => {
      dashboardWs = simulateDashboard();
    }, 1000);
  }, 2000);

} catch (error) {
  console.error('❌ Error iniciando test:', error.message);
  console.log('');
  console.log('🔧 Verifica que el servidor esté ejecutándose:');
  console.log('   cd emergency-dashboard-v2 && node server.js');
}

// Manejar cierre del proceso
process.on('SIGINT', () => {
  console.log('');
  console.log('🛑 Cerrando conexiones...');
  if (mobileWs) mobileWs.close();
  if (dashboardWs) dashboardWs.close();
  process.exit(0);
});
