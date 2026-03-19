const { admin, db } = require('../config/firebase-config');
const logger = require('./LoggerService');

class PushNotificationService {
  /**
   * Envía una notificación push de solicitud de finalización a un usuario específico.
   * @param {string} emergencyId ID de la emergencia.
   * @param {string} action 'resolve' o 'cancel'.
   * @param {string} userId ID del usuario (opcional si se puede obtener de la emergencia).
   */
  async sendFinalizationRequest(emergencyId, action, userId = null) {
    try {
      // 1. Obtener la emergencia para encontrar al usuario si no se proporciona userId
      let targetUserId = userId;
      if (!targetUserId) {
        const emergencyDoc = await db.collection('emergencies').doc(emergencyId).get();
        if (emergencyDoc.exists) {
          const data = emergencyDoc.data();
          logger.info(`🔍 Emergency data for ${emergencyId}:`, JSON.stringify(data, null, 2));
          // El userId puede estar en id, uid, userId o sessionId
          targetUserId = data.userProfile?.uid || data.userProfile?.id || data.userId || data.sessionId;
        }
      }

      if (!targetUserId) {
        logger.warn(`⚠️ No se pudo encontrar el userId para la emergencia ${emergencyId}. No se enviará push.`);
        return false;
      }

      // 2. Obtener el FCM Token del usuario desde la colección 'users'
      // Nota: El FCMService de la app móvil guarda el token en doc(user.uid) de 'users'
      const userDoc = await db.collection('users').doc(targetUserId).get();
      if (!userDoc.exists || !userDoc.data().fcmToken) {
        logger.warn(`⚠️ El usuario ${targetUserId} no tiene un FCM token registrado.`);
        return false;
      }

      const fcmToken = userDoc.data().fcmToken;
      const title = action === 'cancel' ? '¿ANULAR ALERTA?' : '¿FINALIZAR ALERTA?';
      const body = `El centro de control solicita ${action === 'cancel' ? 'anular' : 'finalizar'} tu alerta de emergencia.`;

      // 3. Construir el mensaje FCM
      const message = {
        token: fcmToken,
        notification: {
          title: title,
          body: body,
        },
        data: {
          type: 'emergency_finalization_request',
          emergencyId: emergencyId,
          action: action,
          click_action: 'FLUTTER_NOTIFICATION_CLICK',
        },
        android: {
          priority: 'high',
          notification: {
            channelId: 'emergency_status',
            priority: 'max',
            sound: 'default',
          }
        },
        apns: {
          payload: {
            aps: {
              contentAvailable: true,
              sound: 'default',
            }
          }
        }
      };

      // 4. Enviar mediante Firebase Admin
      const response = await admin.messaging().send(message);
      logger.info(`✅ Push notification enviada con éxito (Finalización ${action}): ${response}`);
      return true;
    } catch (error) {
      logger.error(`❌ Error enviando push notification para ${emergencyId}:`, error);
      return false;
    }
  }
}

module.exports = new PushNotificationService();
