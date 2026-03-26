const { db } = require('../config/firebase-config');
const config = require('../config/app-config');
const FirebaseModel = require('../models/FirebaseModel');

async function syncStats() {
  console.log('--- Sincronizando Estadísticas con Datos Existentes ---');
  
  try {
    const emergenciesSnapshot = await db.collection(config.collections.emergencies).get();
    
    let stats = {
      total: emergenciesSnapshot.size,
      active: 0,
      attending: 0,
      pending_confirmation: 0,
      resolved: 0,
      cancelled: 0
    };

    emergenciesSnapshot.forEach(doc => {
      const data = doc.data();
      if (stats[data.status] !== undefined) {
        stats[data.status]++;
      }
    });

    console.log('📈 Conteo actual:', stats);

    const statsRef = db.collection('stats').doc('global');
    await statsRef.set({
      ...stats,
      lastSync: new Date().toISOString()
    });

    console.log('✅ Estadísticas sincronizadas correctamente.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error syncing stats:', error);
    process.exit(1);
  }
}

syncStats();
