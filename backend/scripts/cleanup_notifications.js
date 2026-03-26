const { db } = require('../config/firebase-config');
const config = require('../config/app-config');
const logger = require('../services/LoggerService');

async function cleanup() {
  console.log('--- Iniciando limpieza de notificaciones huérfanas ---');
  logger.info('Starting manual cleanup of notifications collection');
  
  try {
    const notificationsSnapshot = await db.collection(config.collections.notifications).get();
    console.log(`Total de notificaciones encontradas: ${notificationsSnapshot.size}`);
    
    let deletedCount = 0;
    let batch = db.batch();
    let operationCount = 0;

    for (const doc of notificationsSnapshot.docs) {
      const data = doc.data();
      const emergencyId = data.emergencyId;

      let shouldDelete = false;

      if (!emergencyId) {
        console.log(`🗑️ Notificación ${doc.id} no tiene emergencyId. Programando eliminación.`);
        shouldDelete = true;
      } else {
        const emergencyDoc = await db.collection(config.collections.emergencies).doc(emergencyId).get();
        if (!emergencyDoc.exists) {
          console.log(`🗑️ Notificación ${doc.id} ligada a emergencia inexistente (${emergencyId}). Programando eliminación.`);
          shouldDelete = true;
        }
      }

      if (shouldDelete) {
        batch.delete(doc.ref);
        deletedCount++;
        operationCount++;
      }

      // El límite de batch en Firestore es 500
      if (operationCount >= 400) {
        await batch.commit();
        console.log('✅ Lote parcial de eliminación completado.');
        batch = db.batch();
        operationCount = 0;
      }
    }

    if (operationCount > 0) {
      await batch.commit();
    }

    console.log(`--- Limpieza finalizada. Notificaciones eliminadas: ${deletedCount} ---`);
    logger.info(`Cleanup finished. Deleted ${deletedCount} notifications.`);
    process.exit(0);
  } catch (error) {
    console.error('❌ Error crítico durante la limpieza:', error);
    logger.error('Critical error in cleanup script:', error);
    process.exit(1);
  }
}

cleanup();
