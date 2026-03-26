
const { db: firestore } = require('./backend/config/firebase-config');
const sqlite3 = require('sqlite3').verbose();
const dbSQLite = new sqlite3.Database('./emergencies.db');

async function rectifyStats() {
  console.log('🔄 Rectifying all stats...');

  // 1. Count Firebase Docs
  const snapshot = await firestore.collection('emergency_history').get();
  const firestoreStats = {
    total: 0,
    active: 0,
    attending: 0,
    pending_confirmation: 0,
    resolved: 0,
    cancelled: 0
  };

  snapshot.forEach(doc => {
    const data = doc.data();
    const status = data.status || 'unknown';
    firestoreStats.total++;
    if (firestoreStats[status] !== undefined) {
      firestoreStats[status]++;
    } else if (status === 'cancelled_by_user') {
      firestoreStats.cancelled++; // Count as cancelled
    }
  });

  console.log('Firestore Actual Counts:', firestoreStats);

  // 2. Update Firebase Global Stats
  await firestore.collection('stats').doc('global').set({
    ...firestoreStats,
    lastSync: new Date().toISOString(),
    rectified: true
  });
  console.log('✅ Firebase Global Stats updated.');

  // 3. SQLite Check
  dbSQLite.all('SELECT status FROM emergencies', [], (err, rows) => {
    if (err) {
      console.error('Error reading SQLite:', err);
      return;
    }

    const sqliteStats = {
      total: 0,
      active: 0,
      attending: 0,
      pending_confirmation: 0,
      resolved: 0,
      cancelled: 0
    };

    rows.forEach(row => {
      sqliteStats.total++;
      if (sqliteStats[row.status] !== undefined) {
        sqliteStats[row.status]++;
      }
    });

    console.log('SQLite Actual Counts:', sqliteStats);
    // In this system, Firebase usually syncs SQLite, so we just want them consistent.
  });
}

rectifyStats();
