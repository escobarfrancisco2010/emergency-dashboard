const WebSocket = require('ws');

const ws = new WebSocket('ws://localhost:3001/dashboard');

ws.on('open', () => {
    console.log('Connected to server');

    const message = {
        type: 'emergency_comment',
        emergencyId: 'EMG_DEMO_47', // Using ID from check_db.js
        text: 'SIMULATED TEST COMMENT',
        operator: 'Debug Script',
        timestamp: new Date().toISOString()
    };

    console.log('Sending comment message...');
    ws.send(JSON.stringify(message));

    // Wait a bit for response or broadcast
    setTimeout(() => {
        console.log('Closing connection');
        ws.close();
        process.exit(0);
    }, 2000);
});

ws.on('message', (data) => {
    console.log('Message from server:', JSON.parse(data).type);
});

ws.on('error', (err) => {
    console.error('WS Error:', err.message);
    process.exit(1);
});
