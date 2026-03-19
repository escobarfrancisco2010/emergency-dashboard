const admin = require('firebase-admin');
const serviceAccount = require('../../firebase-service-account.json');

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const db = admin.firestore();

async function listUsers() {
    console.log('--- Iniciando Inspección de Firestore ---');
    console.log(`Proyecto: ${serviceAccount.project_id}`);
    
    try {
        const snapshot = await db.collection('users').get();
        console.log(`Total documentos en coleccion 'users': ${snapshot.size}`);
        
        if (snapshot.empty) {
            console.log('¡La colección está vacía!');
            return;
        }

        snapshot.forEach(doc => {
            const data = doc.data();
            console.log(`\n[UID: ${doc.id}]`);
            console.log(` - Nombre: ${data.fullName}`);
            console.log(` - DNI/CI: ${data.dni}`);
            console.log(` - Email:  ${data.email}`);
        });
        
    } catch (error) {
        console.error('Error al acceder a Firestore:', error);
    }
}

listUsers().catch(console.error);
