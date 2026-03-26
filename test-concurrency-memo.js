const { io } = require('socket.io-client');

// Configuración del Socket.io (usando el namespace /mobile para simular la app)
const SERVER_URL = 'http://127.0.0.1:3001/mobile';

async function runConcurrencyTest() {
  console.log('🚀 Iniciando Prueba de Concurrencia y Memorización (Socket.io)...');
  
  const socket = io(SERVER_URL, {
    transports: ['websocket'],
    forceNew: true
  });

  socket.on('connect', async () => {
    console.log('✅ Conectado al servidor de emergencias (Namespace: /mobile)');

    // 1. Crear 5 emergencias iniciales
    const totalEmergencies = 5;
    const idSeed = Date.now();
    const emergencyIds = [];

    for (let i = 0; i < totalEmergencies; i++) {
        const id = `memo_test_${idSeed}_${i}`;
        emergencyIds.push(id);

        const alert = {
            type: 'emergency_activated',
            emergencyId: id,
            triggerType: 'panic_button',
            userProfile: {
                name: `Usuario Prueba ${i + 1}`,
                phone: `+59590000000${i}`,
                city: 'Asunción',
                neighborhood: i === 0 ? 'CENTRO (DINÁMICO)' : 'ZONA ESTÁTICA'
            },
            location: {
                latitude: -25.2867 + (i * 0.01),
                longitude: -57.6470 + (i * 0.01),
                accuracy: 10,
                address: {
                    city: 'Asunción',
                    neighborhood: i === 0 ? 'CENTRO' : 'ZONA REPOSO'
                }
            },
            timestamp: new Date().toISOString()
        };

        socket.emit('message', alert);
        console.log(`📡 Alerta ${i + 1} enviada: ${alert.emergencyId}`);
        await new Promise(r => setTimeout(r, 500));
    }

    console.log('\n--- FASE DE ACTUALIZACIÓN DINÁMICA ---');
    console.log('Actualizando UNICAMENTE la ubicación del Usuario 1 cada 2 segundos.');
    console.log('Observa el Dashboard: solo el primer item de la lista debería reaccionar.');

    // 2. Loop de actualización solo para la primera emergencia
    let step = 0;
    const interval = setInterval(() => {
      step++;
      const update = {
        type: 'location_update',
        emergencyId: emergencyIds[0],
        location: {
          latitude: -25.2867 + (Math.sin(step / 5) * 0.005),
          longitude: -57.6470 + (Math.cos(step / 5) * 0.005),
          accuracy: 5
        },
        timestamp: new Date().toISOString()
      };

      socket.emit('message', update);
      console.log(`📍 [${step}] Actualización de GPS enviada para ${emergencyIds[0]}`);

      if (step >= 20) {
        clearInterval(interval);
        console.log('\n✅ Prueba finalizada. Revisa el Dashboard para confirmar la estabilidad.');
        socket.disconnect();
        process.exit(0);
      }
    }, 2000);
  });

  socket.on('connect_error', (err) => {
    console.error('❌ Error de conexión:', err.message);
    process.exit(1);
  });
}

runConcurrencyTest();
