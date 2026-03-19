const admin = require('firebase-admin');
const serviceAccount = require('../../firebase-service-account.json');

if (!admin.apps.length) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
}

const auth = admin.auth();

async function checkAuth() {
    const email = 'escobarfrancisco2010@gmail.com';
    console.log(`Buscando UID en Auth para: ${email}`);
    
    try {
        const userRecord = await auth.getUserByEmail(email);
        console.log(`UID encontrado en Auth: ${userRecord.uid}`);
        console.log(`Email en Auth: ${userRecord.email}`);
    } catch (error) {
        console.error('Error al buscar usuario en Auth:', error);
    }
}

checkAuth().catch(console.error);
