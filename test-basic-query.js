const { db } = require('./backend/config/firebase-config');
const logger = require('./backend/services/LoggerService');

async function testQuery() {
  logger.info('🧪 Consultando una sola emergencia sin filtros...');
  try {
    const snapshot = await db.collection('emergencies').limit(1).get();
    if (snapshot.empty) {
      logger.info('❓ No se encontraron emergencias.');
    } else {
      logger.info(`✅ Encontrada: ${snapshot.docs[0].id}`);
    }
  } catch (e) {
    logger.error('❌ Error en consulta básica:', e);
  }
  process.exit(0);
}

setTimeout(testQuery, 2000);
