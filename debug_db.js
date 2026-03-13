const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./emergencies.db');

db.all("PRAGMA table_info(notifications)", (err, rows) => {
    if (err) console.error(err);
    console.log('Notifications columns:', rows.map(r => r.name));
});

db.all("PRAGMA table_info(emergencies)", (err, rows) => {
    if (err) console.error(err);
    console.log('Emergencies columns:', rows.map(r => r.name));
});

db.all("SELECT * FROM notifications LIMIT 5", (err, rows) => {
    if (err) console.error(err);
    console.log('Sample notifications:', rows);
    db.close();
});
