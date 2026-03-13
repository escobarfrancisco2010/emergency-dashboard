const { io } = require('socket.io-client');

async function sendBurst() {
    const socket = io('http://localhost:3001/mobile', {
        transports: ['websocket']
    });

    await new Promise((resolve) => socket.on('connect', resolve));
    console.log('🚀 Conectado. Enviando ráfaga de 5 alertas...');

    for (let i = 1; i <= 5; i++) {
        const emergencyData = {
            type: 'emergency_activated',
            emergencyId: `burst_${Date.now()}_${i}`,
            triggerType: 'panic_button',
            userProfile: {
                fullName: `Alert Burst ${i}`,
                phone: '+595981000000'
            },
            location: {
                latitude: -25.2867 + (Math.random() * 0.01),
                longitude: -57.6470 + (Math.random() * 0.01),
                accuracy: 10
            },
            timestamp: new Date().toISOString()
        };

        socket.emit('message', emergencyData);
        console.log(`📡 Alerta ${i} enviada`);
        await new Promise(r => setTimeout(r, 800)); // Un pequeño delay para ver la animación
    }

    setTimeout(() => {
        socket.disconnect();
        console.log('🏁 Ráfaga completada');
        process.exit(0);
    }, 2000);
}

sendBurst();
