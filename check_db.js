const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join('c:', 'Users', 'escob', 'workspace', 'emergency-dashboard-v2', 'emergencies.db');
const db = new sqlite3.Database(dbPath);

console.log('--- Table Info ---');
db.all("PRAGMA table_info(emergencies)", (err, rows) => {
    if (err) {
        console.error(err);
        return;
    }
    console.log(rows.map(r => `${r.name} (${r.type})`).join(', '));

    console.log('\n--- Recent Emergencies ---');
    db.all("SELECT id, status, comments FROM emergencies ORDER BY activated_at DESC LIMIT 5", (err, rows) => {
        if (err) {
            console.error(err);
            return;
        }
        rows.forEach(r => {
            console.log(`ID: ${r.id}, Status: ${r.status}`);
            console.log(`Comments: ${r.comments}`);
            console.log('-------------------');
        });
        db.close();
    });
});
