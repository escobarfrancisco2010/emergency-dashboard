const admin = require('firebase-admin');
const logger = require('../services/LoggerService');

// Flag paramétrico para habilitar/deshabilitar Firebase
const FIREBASE_ENABLED = process.env.FIREBASE_ENABLED !== 'false';

if (!FIREBASE_ENABLED) {
  logger.warn('⚠️ [MODO OFFLINE] Firebase está desactivado paramétricamente. Usando Mocks.');
  
  // Mock robusto para evitar crashes por encadenamiento de métodos (Fluent API)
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
      // Simular un snapshot vacío inicial
      cb({ docs: [], empty: true, size: 0 });
      return () => {}; // Unsubscribe function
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
        serverTimestamp: () => 'mock-timestamp',
        arrayUnion: () => [],
        arrayRemove: () => [],
        increment: (val) => val,
      }
    }
  };

  module.exports = { admin: mockAdmin, db: mockDb };
} else {
  let serviceAccount;
  try {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      logger.info('🔥 Cargando credenciales de Firebase desde FIREBASE_SERVICE_ACCOUNT');
    } else {
      serviceAccount = require('../../firebase-service-account.json');
      logger.info('🔥 Cargando credenciales de Firebase desde archivo local');
    }

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
    
    const db = admin.firestore();
    db.settings({ 
      ignoreUndefinedProperties: true,
      timestampsInSnapshots: true
    });
    logger.info('✅ Conectado a Firebase Firestore exitosamente');
    
    module.exports = { admin, db };
  } catch (error) {
    logger.error('❌ Error al inicializar Firebase Admin (Modo Online):', error.message);
    process.exit(1);
  }
}
