const { db } = require('../config/firebase-config');

const statusMapping = {
  'activated': 'active',
  'resolved_by_user': 'resolved',
  'cancelled_by_user': 'cancelled',
  // Keep original if they match
  'active': 'active',
  'attending': 'attending',
  'pending_confirmation': 'pending_confirmation',
  'resolved': 'resolved',
  'cancelled': 'cancelled'
};

async function syncMappedStats() {
  console.log('--- Sincronizando Estadísticas con Mapeo de Estados ---');
  
  try {
    const s = await db.collection('emergency_history').get();
    
    let stats = {
      total: s.size,
      active: 0,
      attending: 0,
      pending_confirmation: 0,
      resolved: 0,
      cancelled: 0
    };

    s.forEach(doc => {
      const data = doc.data();
      const mappedStatus = statusMapping[data.status] || data.status;
      if (stats[mappedStatus] !== undefined) {
        stats[mappedStatus]++;
      }
    });

    console.log('📈 Conteo Mapeado:', stats);

    await db.collection('stats').doc('global').set({
      ...stats,
      lastSync: new Date().toISOString()
    });

    console.log('✅ Estadísticas sincronizadas correctly.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error syncing stats:', error);
    process.exit(1);
  }
}

syncMappedStats();
