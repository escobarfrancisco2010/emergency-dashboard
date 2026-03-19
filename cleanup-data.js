const { db } = require('./backend/config/firebase-config');

async function cleanupData() {
  // El usuario dice que hay 31 (1 del domingo, 9 del lunes, 21 de hoy)
  // Quiere quedarse solo con las 10 reales de domingo/lunes.
  const cutoffDate = '2026-03-17T00:00:00.000Z';
  console.log(`🧹 Eliminando pruebas generadas hoy (${cutoffDate} en adelante)...`);
  
  try {
    const snapshot = await db.collection('emergencies')
      .where('activatedAt', '>=', cutoffDate)
      .get();
    
    if (snapshot.empty) {
      console.log('✅ No hay datos para eliminar en ese rango.');
      process.exit(0);
    }
    
    console.log(`🗑️ Eliminando ${snapshot.size} registros de prueba...`);
    
    const batch = db.batch();
    snapshot.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    console.log('✨ Limpieza exitosa. Ahora el total debería ser 10.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

cleanupData();
