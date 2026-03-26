const { db } = require('./config/firebase-config');

async function checkStats() {
  try {
    const doc = await db.collection('stats').doc('global').get();
    if (!doc.exists) {
      console.log('❌ No existe el documento stats/global');
    } else {
      console.log('📊 Estadísticas Globales:', JSON.stringify(doc.data(), null, 2));
    }
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err);
    process.exit(1);
  }
}

checkStats();
