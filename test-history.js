const { db } = require('./backend/config/firebase-config');

async function testQueryHistory() {
  console.log('🔍 PROBANDO QUERY ALL EMERGENCY_HISTORY');
  try {
    const snapshotAll = await db.collection('emergency_history').get();
    console.log(`➡️ Total documents in 'emergency_history': ${snapshotAll.size}`);
    
    if (snapshotAll.size > 0) {
      const data = snapshotAll.docs[0].data();
      console.log('\n📄 Ejemplo de emergencia 0:');
      console.log('ID:', snapshotAll.docs[0].id);
      console.log('activatedAt:', typeof data.activatedAt, data.activatedAt);
      if (data.activatedAt && data.activatedAt.toDate) {
          console.log('Date object:', data.activatedAt.toDate().toISOString());
      }
    }
  } catch (error) {
    console.error('❌ Error de diagnóstico:', error);
  } finally {
    process.exit(0);
  }
}

testQueryHistory();
