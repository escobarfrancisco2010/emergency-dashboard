const { db } = require('../config/firebase-config');

async function deleteCollection(collectionPath, batchSize = 100) {
  const collectionRef = db.collection(collectionPath);
  const query = collectionRef.orderBy('__name__').limit(batchSize);

  return new Promise((resolve, reject) => {
    deleteQueryBatch(db, query, resolve).catch(reject);
  });
}

async function deleteQueryBatch(db, query, resolve) {
  const snapshot = await query.get();

  const batchSize = snapshot.size;
  if (batchSize === 0) {
    resolve();
    return;
  }

  const batch = db.batch();
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });

  await batch.commit();

  // For recurrent delete if more docs exist
  process.nextTick(() => {
    deleteQueryBatch(db, query, resolve);
  });
}

// Custom function for emergency_history to handle sub-collections if possible
// Note: Recursive delete is easier with Firebase CLI or better admin SDK methods if supported
// Here we do a manual check for common subcollections
async function clearAll() {
  console.log('🚀 Iniciando limpieza total de emergencias...');

  try {
    // 1. Limpiar 'emergencies' (legacy)
    console.log('🗑️ Limpiando colección "emergencies"...');
    await deleteCollection('emergencies');

    // 2. Limpiar 'emergency_history'
    console.log('🗑️ Limpiando colección "emergency_history"...');
    const historySnapshot = await db.collection('emergency_history').get();
    
    for (const doc of historySnapshot.docs) {
      // Borrar subcolecciones conocidas
      const subcols = ['logs', 'locationHistory', 'sms_logs'];
      for (const sc of subcols) {
        const subSnapshot = await doc.ref.collection(sc).get();
        if (!subSnapshot.empty) {
          const batch = db.batch();
          subSnapshot.docs.forEach(sdoc => batch.delete(sdoc.ref));
          await batch.commit();
        }
      }
      await doc.ref.delete();
    }

    // 3. Resetear estadísticas
    console.log('📊 Reseteando estadísticas globales a cero...');
    await db.collection('stats').doc('global').set({
      total: 0,
      active: 0,
      attending: 0,
      pending_confirmation: 0,
      resolved: 0,
      cancelled: 0,
      lastSync: new Date().toISOString(),
      lastReset: new Date().toISOString()
    });

    console.log('✅ Limpieza completada exitosamente.');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error durante la limpieza:', err);
    process.exit(1);
  }
}

clearAll();
