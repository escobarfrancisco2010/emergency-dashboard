const { db } = require('./backend/config/firebase-config');

async function testQuery() {
  console.log('🔍 PROBANDO QUERY FIREBASE');
  try {
    const days = 30;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoffString = cutoffDate.toISOString();

    console.log('1. Probando query con STRING:', cutoffString);
    const snapshotStr = await db.collection('emergencies')
      .where('activatedAt', '>=', cutoffString)
      .get();
    
    console.log(`➡️ Resultados con string: ${snapshotStr.size}`);

    console.log('\n2. Probando query con DATE object:', cutoffDate);
    const snapshotDate = await db.collection('emergencies')
      .where('activatedAt', '>=', cutoffDate)
      .get();
    
    console.log(`➡️ Resultados con date: ${snapshotDate.size}`);
    
    // Veamos cómo está almacenado activatedAt en un doc
    const sample = await db.collection('emergencies').limit(1).get();
    if (!sample.empty) {
      const data = sample.docs[0].data();
      const activatedAt = data.activatedAt;
      console.log('\n📄 Ejemplo de affectedAt:');
      if (activatedAt && activatedAt.toDate) {
        console.log('Tipo: Firestore Timestamp ->', activatedAt.toDate().toISOString());
      } else {
        console.log('Tipo:', typeof activatedAt, '->', activatedAt);
      }
    }

  } catch (error) {
    console.error('❌ Error de diagnóstico:', error);
  } finally {
    process.exit(0);
  }
}

testQuery();
