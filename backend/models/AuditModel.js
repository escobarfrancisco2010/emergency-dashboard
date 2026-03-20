const { db, admin } = require('../config/firebase-config');
const logger = require('../services/LoggerService');

class AuditModel {
  /**
   * Crea un nuevo registro de auditoría en Firestore
   * @param {Object} logData Datos del log (userId, username, action, resource, details, success, ipAddress)
   */
  static async create(logData) {
    try {
      const id = `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const logToSave = {
        ...logData,
        timestamp: new Date().toISOString(),
        serverTimestamp: admin.firestore.FieldValue.serverTimestamp(),
        success: logData.success !== undefined ? logData.success : true
      };

      await db.collection('audit_logs').doc(id).set(logToSave);
      return { id, ...logToSave };
    } catch (error) {
      logger.error('❌ Error al crear log de auditoría en Firestore:', error);
      throw error;
    }
  }

  /**
   * Obtiene logs con filtros y paginación
   * @param {Object} filters Filtros (userId, action, resource, success, dateFrom, dateTo)
   * @param {number} limit Cantidad de registros
   * @param {number} page Página (conceptualmente, para offset)
   */
  static async getAll(filters = {}, limit = 50, page = 1) {
    try {
      let query = db.collection('audit_logs').orderBy('serverTimestamp', 'desc');

      if (filters.userId) {
        query = query.where('userId', '==', filters.userId);
      }
      if (filters.action) {
        query = query.where('action', '==', filters.action);
      }
      if (filters.resource) {
        query = query.where('resource', '==', filters.resource);
      }
      if (filters.success !== undefined && filters.success !== 'all') {
        const successBool = filters.success === 'true' || filters.success === true;
        query = query.where('success', '==', successBool);
      }
      if (filters.dateFrom) {
        query = query.where('timestamp', '>=', new Date(filters.dateFrom).toISOString());
      }
      if (filters.dateTo) {
        query = query.where('timestamp', '<=', new Date(filters.dateTo).toISOString());
      }

      const offset = (page - 1) * limit;
      const snapshot = await query.limit(limit + offset).get();
      
      const logs = [];
      snapshot.docs.slice(offset).forEach(doc => {
        logs.push({ id: doc.id, ...doc.data() });
      });

      return logs;
    } catch (error) {
      logger.error('❌ Error al obtener logs de auditoría de Firestore:', error);
      
      // Manejar error de índice faltante
      if (error.code === 9 || error.message.includes('FAILED_PRECONDITION') || error.message.includes('index')) {
        const linkMatch = error.message.match(/https:\/\/console\.firebase\.google\.com[^\s]*/);
        const indexError = new Error('Esta consulta requiere un índice de Firestore.');
        if (linkMatch) {
          indexError.indexLink = linkMatch[0];
          logger.warn('⚠️ Se requiere crear un índice en Firebase. Link:', linkMatch[0]);
        }
        indexError.code = 'INDEX_REQUIRED';
        throw indexError;
      }
      
      throw error;
    }
  }

  /**
   * Obtiene estadísticas rápidas de auditoría
   */
  static async getStats() {
    try {
      const totalSnapshot = await db.collection('audit_logs').count().get();
      const total = totalSnapshot.data().count;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todaySnapshot = await db.collection('audit_logs')
        .where('timestamp', '>=', today.toISOString())
        .count().get();
      const todayCount = todaySnapshot.data().count;

      const failedSnapshot = await db.collection('audit_logs')
        .where('success', '==', false)
        .count().get();
      const failedCount = failedSnapshot.data().count;

      return {
        total,
        today: todayCount,
        failed: failedCount,
        success: total - failedCount
      };
    } catch (error) {
      logger.error('❌ Error al obtener estadísticas de auditoría:', error);
      return { total: 0, today: 0, failed: 0, success: 0 };
    }
  }
}

module.exports = AuditModel;
