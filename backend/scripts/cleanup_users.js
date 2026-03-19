const { db, admin } = require('../config/firebase-config');

async function cleanupUsers() {
  console.log('🧹 Iniciando limpieza de usuarios sin historial...');
  
  const usersSnapshot = await db.collection('users').get();
  
  // Recopilar todos los UIDs que tienen emergencias en cualquiera de las dos colecciones
  const userUidsWithEmergencies = new Set();
  
  const emergenciesSnapshot = await db.collection('emergencies').get();
  emergenciesSnapshot.forEach(doc => {
    const data = doc.data();
    if (data.userProfile && data.userProfile.uid) {
      userUidsWithEmergencies.add(data.userProfile.uid);
    } else if (data.uid) {
      userUidsWithEmergencies.add(data.uid);
    }
  });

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
    // La colección puede no existir
  }

  let deletedCount = 0;
  const usersToDelete = [];
  
  // Identificar usuarios para borrar (Firestore)
  const batch = db.batch();
  usersSnapshot.forEach(doc => {
    if (!userUidsWithEmergencies.has(doc.id)) {
      usersToDelete.push(doc.id);
      batch.delete(doc.ref);
      deletedCount++;
    }
  });

  if (deletedCount > 0) {
    console.log(`⚠️ Se eliminarán ${deletedCount} usuarios de Firestore y Auth.`);
    
    // 1. Confirmar lote de Firestore
    await batch.commit();
    console.log('✅ Usuarios eliminados de la colección "users" en Firestore.');
    
    // 2. Eliminar de Firebase Auth (necesario para que no puedan volver a entrar)
    for (const uid of usersToDelete) {
      try {
        await admin.auth().deleteUser(uid);
        console.log(`   - Perfil Auth eliminado: ${uid}`);
      } catch (e) {
        // Puede fallar si el usuario existe en Firestore pero no en Auth (poco común)
        console.error(`   - Aviso: No se pudo eliminar Auth para ${uid}: ${e.message}`);
      }
    }
    console.log('🎉 Limpieza total completada.');
  } else {
    console.log('✨ No se encontraron usuarios inactivos para limpiar.');
  }
}

cleanupUsers().then(() => process.exit(0)).catch(err => {
  console.error('❌ Error fatal en la limpieza:', err);
  process.exit(1);
});
