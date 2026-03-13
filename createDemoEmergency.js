const WebSocket = require('ws');

const ws = new WebSocket('ws://localhost:3001/mobile');

ws.on('open', function open() {
    console.log('Conectado al servidor WebSocket como dispositivo móvil...');

    const generateEmergencies = () => {
        const types = ['Boton de panico', 'Medica', 'Incendio', 'Accidente', 'Robo'];
        const names = ['Juan Perez', 'Maria Garcia', 'Carlos Lopez', 'Ana Martinez', 'Roberto Silva'];
        const bases = [
            { lat: -25.2637, lng: -57.5759 },
            { lat: -25.2821, lng: -57.5645 },
            { lat: -25.2950, lng: -57.5800 },
            { lat: -25.2750, lng: -57.5500 },
            { lat: -25.2850, lng: -57.6100 }
        ];

        bases.forEach((base, index) => {
            setTimeout(() => {
                const demoEmergency = {
                    type: 'emergency_activated',
                    emergencyId: 'demo_' + Date.now() + '_' + index,
                    triggerType: types[index],
                    location: {
                        latitude: base.lat + (Math.random() * 0.01 - 0.005),
                        longitude: base.lng + (Math.random() * 0.01 - 0.005),
                        accuracy: Math.floor(Math.random() * 20) + 5
                    },
                    userProfile: {
                        name: names[index] + ' (Demo)',
                        phone: '+595 ' + Math.floor(Math.random() * 900000000 + 100000000)
                    },
                    timestamp: new Date().toISOString()
                };

                console.log(`Enviando emergencia demo ${index + 1}...`);
                ws.send(JSON.stringify(demoEmergency));
            }, index * 1000);
        });
    };

    generateEmergencies();

    setTimeout(() => {
        console.log('Desconectando...');
        ws.close();
        process.exit(0);
    }, 7000);
});

ws.on('error', function error(err) {
    console.error('Error de WebSocket:', err);
});
