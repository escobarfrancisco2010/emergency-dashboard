const { db } = require('../config/firebase-config');

async function reportUsers() {
  console.log('🔍 Iniciando reporte de usuarios y emergencias...');
  
  const usersSnapshot = await db.collection('users').get();
  const emergenciesSnapshot = await db.collection('emergencies').get();
  
  const userUidsWithEmergencies = new Set();
  emergenciesSnapshot.forEach(doc => {
    const data = doc.data();
    // Revisar tanto el campo userProfile.uid como el documento en sí
    if (data.userProfile && data.userProfile.uid) {
      userUidsWithEmergencies.add(data.userProfile.uid);
    } else if (data.uid) {
      userUidsWithEmergencies.add(data.uid);
    }
  });

  // También revisar la colección 'emergency_history' por si existe por separado
  try {
    const historySnapshot = await db.collection('emergency_history').get();
    historySnapshot.forEach(doc => {
      const data = doc.data();
      if (data.userProfile && data.userProfile.uid) {
        userUidsWithEmergencies.add(data.userProfile.uid);
      } else if (data.uid) {
        userUidsWithEmergencies.add(data.uid);
      }
    });
  } catch (e) {
    // Si no existe la colección no pasa nada
  }
  
  console.log(`📊 Total de usuarios registrados: ${usersSnapshot.size}`);
  console.log(`📊 Usuarios con al menos una emergencia registrada: ${userUidsWithEmergencies.size}`);
  
  const usersWithoutEmergencies = [];
  usersSnapshot.forEach(doc => {
    if (!userUidsWithEmergencies.has(doc.id)) {
      usersWithoutEmergencies.push({ id: doc.id, ...doc.data() });
    }
  });
  
  console.log(`⚠️ Usuarios sin historial de emergencias: ${usersWithoutEmergencies.size}`);
  console.log('\n--- LISTA DE USUARIOS INACTIVOS ---');
  usersWithoutEmergencies.forEach(u => {
    console.log(`   - [ID: ${u.id}] ${u.fullName || 'Sin Nombre'} (${u.email || 'Sin Email'}) - DNI: ${u.dni || 'N/A'}`);
  });
  console.log('----------------------------------\n');
  
  if (usersWithoutEmergencies.length > 0) {
    console.log('💡 Para eliminar estos usuarios, usa el script de cleanup.');
  }
}

reportUsers().then(() => process.exit(0)).catch(err => {
  console.error('❌ Error:', err);
  process.exit(1);
});
