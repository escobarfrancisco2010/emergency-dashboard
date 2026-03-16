const admin = require('firebase-admin');
const path = require('path');
const logger = require('../services/LoggerService');

const serviceAccount = require('../../firebase-service-account.json');

try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
  
  const db = admin.firestore();
  db.settings({ ignoreUndefinedProperties: true });
  logger.info('🔥 Conectado a Firebase Firestore exitosamente (ignoreUndefinedProperties: true)');
  
  module.exports = { admin, db };
} catch (error) {
  logger.error('❌ Error al inicializar Firebase Admin:', error);
  process.exit(1);
}
