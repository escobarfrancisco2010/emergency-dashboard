const { db } = require('./backend/config/firebase-config');

async function testFirebase() {
  console.log('🧪 Probando conexión a Firebase Firestore...');
  try {
    const testDoc = db.collection('system_tests').doc('connection_check');
    await testDoc.set({
      lastTest: new Date().toISOString(),
      status: 'success',
      message: 'Cloud migration successful'
    });
    
    const doc = await testDoc.get();
    console.log('✅ Documento de prueba guardado y recuperado:', doc.data());
    
    console.log('🔥 MIGRACIÓN VERIFICADA: El backend puede escribir en Firestore.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error en la prueba de Firebase:', error);
    process.exit(1);
  }
}

testFirebase();
