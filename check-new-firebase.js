const admin = require('firebase-admin');
const path = require('path');

// Initialize Firebase with the service account from the workspace
const serviceAccountPath = path.join(__dirname, 'firebase-service-account.json');
let serviceAccount;
try {
  serviceAccount = require(serviceAccountPath);
} catch (error) {
  console.error('❌ Error loading firebase-service-account.json. Please ensure it exists.');
  process.exit(1);
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function checkDatabase() {
  console.log('🔍 Verificando datos en el nuevo proyecto de Firebase...');
  console.log(`📌 Proyecto ID: ${serviceAccount.project_id}`);
  
  try {
    const collections = ['users', 'emergencies', 'admins', 'audit_logs', 'notifications'];
    
    for (const collName of collections) {
      const snapshot = await db.collection(collName).get();
      console.log(`\n📂 Colección: ${collName}`);
      console.log(`📊 Cantidad de documentos: ${snapshot.size}`);
      
      if (snapshot.size > 0) {
        if (collName === 'admins') {
          snapshot.forEach(doc => {
            console.log(`   - Admin ID: ${doc.id}, Data:`, doc.data());
          });
        } else if (collName === 'users') {
          snapshot.forEach(doc => {
            console.log(`   - User ID: ${doc.id}, Role: ${doc.data().role || 'user'}`);
          });
        }
      }
    }
    
    console.log('\n✅ Verificación completada.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error verificando base de datos:', error);
    process.exit(1);
  }
}

checkDatabase();
