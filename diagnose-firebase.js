const admin = require('firebase-admin');
const config = require('./backend/config/firebase-config');

async function checkFirebaseDates() {
  console.log('🔍 INICIANDO DIAGNÓSTICO DE FECHAS EN FIREBASE');
  try {
    const snapshot = await config.db.collection('emergencies')
      .limit(10)
      .get();
      
    if (snapshot.empty) {
      console.log('❌ No hay emergencias en la colección "emergencies"');
      return;
    }
    
    console.log(`✅ Encontradas ${snapshot.size} emergencias de muestra`);
    
    let stringDates = 0;
    let timestampDates = 0;
    
    snapshot.forEach(doc => {
      const data = doc.data();
      console.log(`\n📄 ID: ${doc.id}`);
      console.log(`   - status: ${data.status}`);
      
      if (data.activatedAt) {
        const type = typeof data.activatedAt;
        const isFirestoreTimestamp = data.activatedAt && typeof data.activatedAt.toDate === 'function';
        
        console.log(`   - activatedAt type: ${isFirestoreTimestamp ? 'Firestore Timestamp' : type}`);
        console.log(`   - activatedAt value: ${isFirestoreTimestamp ? data.activatedAt.toDate().toISOString() : data.activatedAt}`);
        
        if (typeof data.activatedAt === 'string') stringDates++;
        if (isFirestoreTimestamp) timestampDates++;
      } else {
        console.log('   - activatedAt: NO EXISTE');
      }
    });

    console.log('\n📊 RESUMEN:');
    console.log(`   Fechas como String: ${stringDates}`);
    console.log(`   Fechas como Timestamp: ${timestampDates}`);

  } catch (error) {
    console.error('❌ Error de diagnóstico:', error);
  } finally {
    process.exit(0);
  }
}

checkFirebaseDates();
