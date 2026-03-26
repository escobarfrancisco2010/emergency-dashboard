
const { db: firestore } = require('./backend/config/firebase-config');
const sqlite3 = require('sqlite3').verbose();
const dbSQLite = new sqlite3.Database('./emergencies.db');

async function syncToFirebase() {
  console.log('🚀 Starting deep sync from SQLite to Firestore...');
  
  return new Promise((resolve, reject) => {
    dbSQLite.all('SELECT * FROM emergencies', [], async (err, rows) => {
      if (err) {
        console.error('Error reading SQLite:', err);
        return reject(err);
      }

      console.log(`Found ${rows.length} total emergencies in SQLite.`);
      
      let syncedCount = 0;
      for (const row of rows) {
        // Map SQLite row to Firebase structure
        const emergency = {
          id: row.id,
          triggerType: row.trigger_type,
          status: row.status,
          activatedAt: row.activated_at ? new Date(row.activated_at) : null,
          lastLocationUpdate: row.last_location_update ? new Date(row.last_location_update) : null,
          resolvedAt: row.resolved_at ? new Date(row.resolved_at) : null,
          cancelledAt: row.cancelled_at ? new Date(row.cancelled_at) : null,
          resolutionNotes: row.resolution_notes || '',
          cancellationReason: row.cancellation_reason || '',
          attendingAt: row.attended_at ? new Date(row.attended_at) : null,
          attendanceNotes: row.attendance_notes || '',
          assignedOperator: row.attending_operator || '',
          location: {
            latitude: row.latitude,
            longitude: row.longitude,
            accuracy: row.accuracy,
            address: row.address ? JSON.parse(row.address) : {}
          },
          userProfile: row.user_profile ? JSON.parse(row.user_profile) : {},
          medicalProfile: row.medical_profile ? JSON.parse(row.medical_profile) : {},
          contacts: row.contacts ? JSON.parse(row.contacts) : [],
          comments: row.comments ? JSON.parse(row.comments) : [],
          updatedAt: new Date()
        };

        try {
          await firestore.collection('emergency_history').doc(emergency.id).set(emergency, { merge: true });
          syncedCount++;
        } catch (e) {
          console.error(`Error syncing ${emergency.id}:`, e);
        }
      }

      console.log(`✅ Synced ${syncedCount} documents to Firestore.`);
      
      // Recalculate stats
      const finalStats = { 
        total: rows.length,
        active: rows.filter(r => r.status === 'active').length,
        attending: rows.filter(r => r.status === 'attending').length,
        pending_confirmation: rows.filter(r => r.status === 'pending_confirmation').length,
        resolved: rows.filter(r => r.status === 'resolved').length,
        cancelled: rows.filter(r => r.status === 'cancelled').length
      };
      
      await firestore.collection('stats').doc('global').set({
        ...finalStats,
        lastSync: new Date().toISOString(),
        rectified: true
      });
      
      console.log('✅ Final Stats in Firebase:', finalStats);
      resolve();
    });
  });
}

syncToFirebase().then(() => {
  console.log('🏁 Sync complete.');
  process.exit(0);
});
