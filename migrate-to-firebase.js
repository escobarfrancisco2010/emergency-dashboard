const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { db: firestore, admin } = require('./backend/config/firebase-config');
const logger = require('./backend/services/LoggerService');

const dbPath = path.join(__dirname, 'emergencies.db');
const sqliteDb = new sqlite3.Database(dbPath);

async function migrateData() {
  logger.info('🚀 Iniciando migración de datos de SQLite a Firebase...');

  try {
    // 1. Migrar Emergencias
    const emergencies = await new Promise((resolve, reject) => {
      sqliteDb.all('SELECT * FROM emergencies', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    logger.info(`📦 Encontradas ${emergencies.length} emergencias en SQLite.`);

    for (const row of emergencies) {
      const emergencyId = row.id;
      const data = {
        id: row.id,
        triggerType: row.trigger_type,
        status: row.status,
        activatedAt: row.activated_at,
        lastLocationUpdate: row.last_location_update,
        resolvedAt: row.resolved_at,
        cancelledAt: row.cancelled_at,
        resolutionNotes: row.resolution_notes,
        cancellationReason: row.cancellation_reason,
        attendingAt: row.attended_at,
        attendanceNotes: row.attendance_notes,
        assignedOperator: row.attending_operator,
        location: {
          latitude: row.latitude,
          longitude: row.longitude,
          accuracy: row.accuracy,
          address: row.address ? JSON.parse(row.address) : null
        },
        userProfile: row.user_profile ? JSON.parse(row.user_profile) : null,
        medicalProfile: row.medical_profile ? JSON.parse(row.medical_profile) : null,
        contacts: row.contacts ? JSON.parse(row.contacts) : null,
        comments: row.comments ? JSON.parse(row.comments) : [],
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };

      await firestore.collection('emergencies').doc(emergencyId).set(data, { merge: true });
      logger.info(`✅ Emergencia ${emergencyId} migrada.`);
    }

    // 2. Migrar Historial de Ubicación
    const locationHistory = await new Promise((resolve, reject) => {
      sqliteDb.all('SELECT * FROM location_history', [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });

    logger.info(`📦 Encontrados ${locationHistory.length} registros de historial de ubicación en SQLite.`);

    for (const row of locationHistory) {
      const emergencyId = row.emergency_id;
      const historyRef = firestore.collection('emergencies').doc(emergencyId).collection('locationHistory');
      
      const historyData = {
        latitude: row.latitude,
        longitude: row.longitude,
        accuracy: row.accuracy,
        address: row.address ? JSON.parse(row.address) : null,
        timestamp: row.timestamp,
        serverTimestamp: admin.firestore.FieldValue.serverTimestamp()
      };

      // Usar un ID determinístico para evitar duplicados en el historial
      const historyId = `history_${row.id}`;
      await historyRef.doc(historyId).set(historyData, { merge: true });
    }

    logger.info('🎉 Migración completada exitosamente.');
  } catch (error) {
    logger.error('❌ Error durante la migración:', error);
  } finally {
    sqliteDb.close();
    process.exit(0);
  }
}

migrateData();
