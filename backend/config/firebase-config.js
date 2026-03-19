const admin = require('firebase-admin');
const path = require('path');
const logger = require('../services/LoggerService');

let serviceAccount;

try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    logger.info('🔥 Cargando credenciales de Firebase desde FIREBASE_SERVICE_ACCOUNT');
  } else {
    serviceAccount = require('../../firebase-service-account.json');
    logger.info('🔥 Cargando credenciales de Firebase desde archivo local');
  }
} catch (error) {
  logger.error('❌ Error crítico al cargar credenciales de Firebase:', error.message);
  process.exit(1);
}

try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  
  const db = admin.firestore();
  db.settings({ ignoreUndefinedProperties: true });
  logger.info('✅ Conectado a Firebase Firestore exitosamente');
  
  module.exports = { admin, db };
} catch (error) {
  logger.error('❌ Error al inicializar Firebase Admin:', error);
  process.exit(1);
}
