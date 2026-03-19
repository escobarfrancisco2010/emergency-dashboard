const { db } = require('./backend/config/firebase-config');
const logger = require('./backend/services/LoggerService');

async function inspectEmergencies() {
  logger.info('🧪 Inspecting emergency location data in Firestore...');
  try {
    const snapshot = await db.collection('emergencies').orderBy('activatedAt', 'desc').limit(5).get();
    if (snapshot.empty) {
      logger.info('❓ No emergencies found.');
    } else {
      snapshot.forEach(doc => {
        const data = doc.data();
        logger.info(`--- Emergency ID: ${doc.id} ---`);
        logger.info(`Status: ${data.status}`);
        logger.info(`Trigger: ${data.triggerType}`);
        logger.info(`Address Object: ${JSON.stringify(data.location?.address || {}, null, 2)}`);
        logger.info(`User Profile City: ${data.userProfile?.city || 'N/A'}`);
        logger.info(`User Profile Neighborhood: ${data.userProfile?.neighborhood || 'N/A'}`);
        logger.info('--------------------------');
      });
    }
  } catch (e) {
    logger.error('❌ Error during inspection:', e);
  }
  process.exit(0);
}

inspectEmergencies();
