const { db } = require('../config/firebase-config');
const FirebaseModel = require('../models/FirebaseModel');

async function initStats() {
  console.log('--- Inicializando Estadísticas Globales ---');
  
  try {
    const statsRef = db.collection('stats').doc('global');
    const doc = await statsRef.get();
    
    if (!doc.exists) {
      console.log('📝 Documento no existe. Inicializando en cero...');
      await statsRef.set({
        total: 0,
        active: 0,
        attending: 0,
        pending_confirmation: 0,
        resolved: 0,
        cancelled: 0,
        lastUpdated: new Date().toISOString()
      });
    } else {
      console.log('✅ El documento de estadísticas ya existe.');
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error initializing stats:', error);
    process.exit(1);
  }
}

initStats();
