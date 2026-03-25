const admin = require('firebase-admin');

// Rutas a las credenciales
const oldProjectAccount = require('c:/Users/escob/workspace/emergency-response-syste-cda9e-firebase-adminsdk-fbsvc-a493bd6265.json');
const newProjectAccount = require('c:/Users/escob/Downloads/emergency-response-syste-55da1-firebase-adminsdk-fbsvc-491234afaf.json');

// Inicializar app ORIGEN (Spark)
const oldApp = admin.initializeApp({
  credential: admin.credential.cert(oldProjectAccount)
}, 'old-project');

// Inicializar app DESTINO (Blaze)
const newApp = admin.initializeApp({
  credential: admin.credential.cert(newProjectAccount)
}, 'new-project');

const oldDb = oldApp.firestore();
const newDb = newApp.firestore();

// Colecciones a migrar
const collectionsToMigrate = ['admins', 'users', 'emergencies', 'audit_logs'];

async function migrateCollection(collectionName) {
  console.log(`\n📦 Iniciando migración de la colección: "${collectionName}"...`);
  try {
    const snapshot = await oldDb.collection(collectionName).get();
    if (snapshot.empty) {
      console.log(`ℹ️ La colección "${collectionName}" está vacía en el origen.`);
      return;
    }

    console.log(`📄 Encontrados ${snapshot.size} documentos en "${collectionName}".`);
    
    let successCount = 0;
    let failCount = 0;

    // Usar lotes (batches) para mayor eficiencia
    const batchSize = 500;
    let batch = newDb.batch();
    let count = 0;

    for (const doc of snapshot.docs) {
      const docRef = newDb.collection(collectionName).doc(doc.id);
      batch.set(docRef, doc.data());
      
      count++;
      if (count === batchSize) {
        await batch.commit();
        successCount += count;
        console.log(`  âœ… Procesados ${successCount} documentos...`);
        batch = newDb.batch();
        count = 0;
      }
    }

    // Commitear el resto
    if (count > 0) {
      await batch.commit();
      successCount += count;
    }

    console.log(`âœ… Migración exitosa de "${collectionName}": ${successCount} documentos creados.`);
  } catch (error) {
    console.error(`â Œ Error migrando colección "${collectionName}":`, error.message);
  }
}

async function startMigration() {
  console.log('🚀 INICIANDO MIGRACIÃ“N DE FIRESTORE (Spark -> Blaze)');
  console.log('----------------------------------------------------');
  
  for (const collection of collectionsToMigrate) {
    await migrateCollection(collection);
  }

  console.log('\nâœ… MIGRACIÃ“N COMPLETADA!');
  process.exit(0);
}

startMigration();
