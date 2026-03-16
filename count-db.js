const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.join(__dirname, 'emergencies.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.get('SELECT COUNT(*) as count FROM emergencies', [], (err, row) => {
    if (err) console.error(err);
    else console.log(`Emergencies count: ${row.count}`);
  });
  db.get('SELECT COUNT(*) as count FROM location_history', [], (err, row) => {
    if (err) console.error(err);
    else console.log(`Location History count: ${row.count}`);
  });
  db.close();
});
