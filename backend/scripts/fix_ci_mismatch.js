const admin = require('firebase-admin');
const serviceAccount = require('../../firebase-service-account.json');

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();

async function fixUserData() {
    const activeUid = 'LzWI6OntTHWejsCTPbuTva7bq8p1';
    const orphanUid = 'YHhg92lAB7bMqYwUVWlV5GKeI1m2';
    const correctCi = '4026957';

    console.log(`--- Corrigiendo datos para UID Activo: ${activeUid} ---`);
    
    const activeDocRef = db.collection('users').doc(activeUid);
    const orphanDocRef = db.collection('users').doc(orphanUid);

    // 1. Actualizar el documento activo con el CI correcto y nombre limpio
    await activeDocRef.update({
        dni: correctCi,
        fullName: 'Francisco Escobar' // Mantener el nombre del activo o actualizar si se prefiere
    });
    console.log(`✅ Documento activo actualizado con CI: ${correctCi}`);

    // 2. Eliminar el documento huérfano/duplicado
    await orphanDocRef.delete();
    console.log(`✅ Documento huérfano ${orphanUid} eliminado.`);

    console.log('--- Proceso de corrección finalizado ---');
}

fixUserData().catch(console.error);
