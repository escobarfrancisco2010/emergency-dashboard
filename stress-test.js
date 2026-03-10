const { io } = require('socket.io-client');

// CONFIGURACIÓN
const SERVER_URL = 'http://localhost:3001/mobile';
const TOTAL_CLIENTS = 100;
const DELAY_BETWEEN_CLIENTS = 50; // ms
const ALERTS_PER_CLIENT = 1;

console.log(`🚀 Iniciando Prueba de Estrés: ${TOTAL_CLIENTS} clientes simultáneos...\n`);

let activeConnections = 0;
let totalAlertsSent = 0;
let totalErrors = 0;

function createClient(id) {
    const socket = io(SERVER_URL, {
        transports: ['websocket'],
        forceNew: true
    });

    socket.on('connect', () => {
        activeConnections++;
        // console.log(`[Cliente ${id}] Conectado`);

        // Enviar alerta
        setTimeout(() => {
            sendAlert(socket, id);
        }, Math.random() * 2000);
    });

    socket.on('connect_error', (err) => {
        totalErrors++;
        console.error(`[Cliente ${id}] Error de conexión:`, err.message);
    });

    socket.on('disconnect', () => {
        activeConnections--;
    });

    socket.on('message', (data) => {
        if (data.type === 'dashboard_response') {
            // console.log(`[Cliente ${id}] Respuesta recibida del dashboard`);
        }
    });
}

function sendAlert(socket, id) {
    const emergencyId = `stress_test_${id}_${Date.now()}`;
    const emergencyData = {
        type: 'emergency_activated',
        emergencyId: emergencyId,
        triggerType: 'stress_test',
        userProfile: {
            fullName: `Usuario Estrés ${id}`,
            phone: `+595900000${id}`
        },
        location: {
            latitude: -25.2867 + (Math.random() - 0.5) * 0.05,
            longitude: -57.6470 + (Math.random() - 0.5) * 0.05,
            accuracy: 10
        },
        timestamp: new Date().toISOString()
    };

    try {
        socket.emit('message', emergencyData);
        totalAlertsSent++;
    } catch (err) {
        totalErrors++;
        console.error(`[Cliente ${id}] Error enviando alerta:`, err.message);
    }
}

// Iniciar clientes secuencialmente para no saturar el event loop local de golpe
let clientCount = 0;
const interval = setInterval(() => {
    clientCount++;
    createClient(clientCount);

    if (clientCount >= TOTAL_CLIENTS) {
        clearInterval(interval);

        // Reporte final después de un tiempo
        setTimeout(() => {
            console.log('\n--- REPORTE DE PRUEBA DE ESTRÉS ---');
            console.log(`Clientes totales intentados: ${TOTAL_CLIENTS}`);
            console.log(`Conexiones activas: ${activeConnections}`);
            console.log(`Alertas enviadas: ${totalAlertsSent}`);
            console.log(`Errores detectados: ${totalErrors}`);
            console.log('-----------------------------------\n');
            process.exit(0);
        }, 10000);
    }
}, DELAY_BETWEEN_CLIENTS);
