const emergencyService = require('./backend/services/EmergencyService');
const logger = require('./backend/services/LoggerService');

async function verifyMigration() {
  logger.info('🔍 Iniciando verificación de migración a Firebase...');

  try {
    // 1. Probar obtención de todas las emergencias (Historial)
    logger.info('--- Probando getAllEmergencies (Página 1) ---');
    const history = await emergencyService.getAllEmergencies(1, 10);
    logger.info(`📋 Recuperadas ${history.length} emergencias del historial.`);
    if (history.length > 0) {
      logger.info(`✨ Ejemplo: ID=${history[0].id}, Status=${history[0].status}, Trigger=${history[0].triggerType}`);
    }

    // 2. Probar estadísticas
    logger.info('--- Probando getStats ---');
    const stats = await emergencyService.getStats();
    logger.info('📊 Estadísticas recuperadas:', JSON.stringify(stats, null, 2));

    // 3. Probar analíticas
    logger.info('--- Probando getAnalytics (30 días) ---');
    const analytics = await emergencyService.getAnalytics(30);
    logger.info('📈 Analíticas recuperadas exitosamente.');
    logger.info(`- Tendencias: ${analytics.trends.length} días`);
    logger.info(`- Ubicaciones: ${analytics.locations.length} registradas`);
    logger.info(`- Tipos: ${analytics.triggerTypes.length} categorías`);
    logger.info(`- Resumen General: ${JSON.stringify(analytics.generalStats)}`);

    logger.info('✅ Verificación completada exitosamente.');
  } catch (error) {
    logger.error('❌ Error durante la verificación:', error);
  } finally {
    process.exit(0);
  }
}

// Pequeño delay para asegurar conexión a Firebase
setTimeout(verifyMigration, 2000);
