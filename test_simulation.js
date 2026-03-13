const WebSocket = require('ws');
const ws = new WebSocket('ws://localhost:3001/dashboard');

ws.on('open', () => {
    console.log('Connected to dashboard WS');
    const simulation = {
        type: 'simulate_emergency',
        triggerType: 'fire',
        userProfile: { fullName: 'Test Simulation User' },
        location: { latitude: -25.3, longitude: -57.6, address: 'Test Avenue 123' }
    };
    ws.send(JSON.stringify(simulation));
    console.log('Simulation signal sent');

    setTimeout(() => {
        ws.close();
    }, 2000);
});

ws.on('message', (data) => {
    console.log('Received:', data.toString());
});

ws.on('error', (err) => console.error('WS Error:', err));
