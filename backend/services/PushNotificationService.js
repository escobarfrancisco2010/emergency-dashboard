const { admin, db } = require('../config/firebase-config');
const logger = require('./LoggerService');

class PushNotificationService {
  /**
   * Envía una notificación push genérica a un usuario.
   * @param {string} emergencyId ID de la emergencia.
   * @param {string} type Tipo de notificación.
   * @param {string} title Título visible.
   * @param {string} body Cuerpo visible.
   * @param {Object} extraData Datos adicionales para el payload.
   */
  async sendNotification(emergencyId, type, title, body, extraData = {}) {
    try {
      // 1. Obtener la emergencia para encontrar al usuario
      const emergencyDoc = await db.collection('emergencies').doc(emergencyId).get();
      if (!emergencyDoc.exists) {
        logger.warn(`⚠️ No se encontró la emergencia ${emergencyId} para enviar push.`);
        return false;
      }

      const data = emergencyDoc.data();
      const targetUserId = data.userProfile?.uid || data.userProfile?.id || data.userId || data.sessionId;

      if (!targetUserId) {
        logger.warn(`⚠️ No se pudo encontrar el userId para la emergencia ${emergencyId}.`);
        return false;
      }

      // 2. Obtener el FCM Token
      const userDoc = await db.collection('users').doc(targetUserId).get();
      if (!userDoc.exists || !userDoc.data().fcmToken) {
        logger.warn(`⚠️ El usuario ${targetUserId} no tiene un FCM token registrado.`);
        return false;
      }

      const fcmToken = userDoc.data().fcmToken;

      // 3. Construir el mensaje FCM
      const message = {
        token: fcmToken,
        notification: {
          title: title,
          body: body,
        },
        data: {
          type: type,
          emergencyId: emergencyId,
          click_action: 'FLUTTER_NOTIFICATION_CLICK',
          ...extraData
        },
        android: {
          priority: 'high',
          notification: {
            channelId: 'emergency_status',
            priority: 'max',
            sound: 'default',
            tag: emergencyId, // Colapsar por ID de emergencia
          }
        },
        apns: {
          payload: {
            aps: {
              contentAvailable: true,
              sound: 'default',
              threadId: emergencyId,
            }
          }
        }
      };

      // 4. Enviar
      const response = await admin.messaging().send(message);
      logger.info(`✅ FCM [${type}] enviado a ${targetUserId}: ${response}`);
      return true;
    } catch (error) {
      logger.error(`❌ Error FCM [${type}] para ${emergencyId}:`, error);
      return false;
    }
  }

  async sendFinalizationRequest(emergencyId, action) {
    const title = action === 'cancel' ? '¿ANULAR ALERTA?' : '¿FINALIZAR ALERTA?';
    const body = `El centro de control solicita ${action === 'cancel' ? 'anular' : 'finalizar'} tu alerta de emergencia.`;
    return this.sendNotification(emergencyId, 'emergency_finalization_request', title, body, { action });
  }

  async sendStatusUpdate(emergencyId, status, message) {
    const title = status === 'attending' ? 'OPERADOR ASIGNADO' : 'ACTUALIZACIÓN DE EMERGENCIA';
    return this.sendNotification(emergencyId, 'emergency_status_update', title, message, { status });
  }

  async sendDashboardResponse(emergencyId, message) {
    return this.sendNotification(emergencyId, 'dashboard_response', 'MENSAJE DEL OPERADOR', message);
  }
}

module.exports = new PushNotificationService();
