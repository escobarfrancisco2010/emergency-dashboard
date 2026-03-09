const EmergencyDatabase = require('./database');
const db = new EmergencyDatabase();

async function test() {
    const notification = {
        type: 'test',
        title: 'Test Title',
        message: 'Test Message',
        timestamp: new Date().toISOString()
    };

    try {
        console.log('Inserting test notification...');
        const id = await db.createNotification(notification);
        console.log('Inserted notification with ID:', id);

        const notifications = await db.getNotifications(5);
        console.log('Total notifications in DB:', notifications.length);
        console.log('First notification:', notifications[0]);
    } catch (err) {
        console.error('Error during test:', err);
    } finally {
        db.close();
    }
}

test();
