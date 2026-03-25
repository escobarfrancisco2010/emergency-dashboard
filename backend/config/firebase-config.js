const admin = require('firebase-admin');
const logger = require('../services/LoggerService');

// Flag paramétrico para habilitar/deshabilitar Firebase
const FIREBASE_ENABLED = process.env.FIREBASE_ENABLED !== 'false';

// Intentar inicializar la instancia real de Firebase (siempre se intenta para Auth)
let realAdmin = null;
let realDb = null;
let serviceAccount = null;

try {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    logger.info('🔥 Credenciales de Firebase detectadas en FIREBASE_SERVICE_ACCOUNT');
  } else {
    try {
      serviceAccount = require('../../firebase-service-account.json');
      logger.info('🔥 Credenciales de Firebase detectadas en archivo local');
    } catch (e) {
      logger.warn('⚠️ No se encontraron credenciales de Firebase (archivo local ausente)');
    }
  }

  if (serviceAccount) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    realAdmin = admin;
    realDb = admin.firestore();
    realDb.settings({ 
      ignoreUndefinedProperties: true,
      timestampsInSnapshots: true
    });
    logger.info('✅ Firebase Admin inicializado correctamente para Autenticación');
  }
} catch (error) {
  logger.error('❌ Fallo al inicializar Firebase Admin:', error.message);
}

// Mocks para cuando Firebase está desactivado para funciones generales
const mockFirestoreChain = {
  doc: () => mockFirestoreChain,
  collection: () => mockFirestoreChain,
  where: () => mockFirestoreChain,
  orderBy: () => mockFirestoreChain,
  limit: () => mockFirestoreChain,
  offset: () => mockFirestoreChain,
  count: () => ({
    get: async () => ({
      data: () => ({ count: 0 })
    })
  }),
  get: async () => ({ 
    exists: false, 
    empty: true, 
    docs: [], 
    data: () => ({}),
    size: 0,
    forEach: (cb) => {}
  }),
  set: async () => ({ success: true }),
  update: async () => ({ success: true }),
  add: async () => ({ id: 'mock-id' }),
  delete: async () => ({ success: true }),
  onSnapshot: (cb) => { 
    cb({ docs: [], empty: true, size: 0 });
    return () => {};
  }
};

const mockDb = {
  ...mockFirestoreChain,
  settings: () => {},
  batch: () => ({
    set: () => {},
    update: () => {},
    delete: () => {},
    commit: async () => {}
  })
};

const mockAdmin = {
  messaging: () => ({
    send: async () => 'mock-fcm-response'
  }),
  credential: {
    cert: () => ({})
  },
  initializeApp: () => {},
  firestore: {
    FieldValue: {
      serverTimestamp: () => new Date(),
      arrayUnion: () => [],
      arrayRemove: () => [],
      increment: (val) => val,
    }
  }
};

// Exportar según el flag FIREBASE_ENABLED (pero siempre proveer la instancia real para Auth)
const configToExport = {
  admin: FIREBASE_ENABLED ? (realAdmin || mockAdmin) : mockAdmin,
  db: FIREBASE_ENABLED ? (realDb || mockDb) : mockDb,
  authDb: realDb || mockDb, // Esta SIEMPRE intentará ser la real
  firebaseAdmin: realAdmin || mockAdmin // Referencia al admin real para FieldValues en Auth
};

module.exports = configToExport;
