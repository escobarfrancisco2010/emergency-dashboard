const FirebaseModel = require('./backend/models/FirebaseModel');
const logger = require('./backend/services/LoggerService');

async function testSimple() {
  logger.info('🧪 Probando FirebaseModel.getAll()...');
  try {
    const history = await FirebaseModel.getAll(1, 5);
    logger.info(`✅ getAll exitoso: ${history.length} docs`);
  } catch (e) { logger.error('❌ Falló getAll:', e); }

  logger.info('🧪 Probando FirebaseModel.getStats()...');
  try {
    const stats = await FirebaseModel.getStats();
    logger.info(`✅ getStats exitoso: ${JSON.stringify(stats)}`);
  } catch (e) { logger.error('❌ Falló getStats:', e); }

  process.exit(0);
}

setTimeout(testSimple, 2000);
