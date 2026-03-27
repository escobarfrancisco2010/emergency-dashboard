const { db } = require('./backend/config/firebase-config');

async function testQueryAll() {
  console.log('🔍 PROBANDO QUERY ALL FIREBASE');
  try {
    const snapshotAll = await db.collection('emergencies').get();
    console.log(`➡️ Total documents in 'emergencies': ${snapshotAll.size}`);
    
    if (snapshotAll.size > 0) {
      const data = snapshotAll.docs[0].data();
      console.log('\n📄 Ejemplo de emergencia 0:');
      console.log('ID:', snapshotAll.docs[0].id);
      console.log('activatedAt:', typeof data.activatedAt, data.activatedAt);
      if (data.activatedAt && data.activatedAt.toDate) {
          console.log('Date object:', data.activatedAt.toDate().toISOString());
      }
      
      console.log('\n📄 Ejemplo de emergencia 1:');
      if (snapshotAll.size > 1) {
        const data1 = snapshotAll.docs[1].data();
        console.log('ID:', snapshotAll.docs[1].id);
        console.log('activatedAt:', typeof data1.activatedAt, data1.activatedAt);
        if (data1.activatedAt && data1.activatedAt.toDate) {
            console.log('Date object:', data1.activatedAt.toDate().toISOString());
        }
      }
    }

  } catch (error) {
    console.error('❌ Error de diagnóstico:', error);
  } finally {
    process.exit(0);
  }
}

testQueryAll();
