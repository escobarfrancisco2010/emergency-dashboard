const { db, admin } = require('../config/firebase-config');
const logger = require('../services/LoggerService');

class FirebaseModel {
  /**
   * Guarada o actualiza una emergencia en Firestore
   */
  static async saveEmergency(emergencyData) {
    try {
      const emergencyId = emergencyData.id;
      if (!emergencyId) throw new Error('ID de emergencia requerido');
      
      const docRef = db.collection('emergencies').doc(emergencyId);
      
      // Preparar data para Firestore (sacar nested objects que no queremos o normalizar)
      const dataToSave = {
        ...emergencyData,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      
      // Si es nueva, añadir createdAt
      await docRef.set(dataToSave, { merge: true });
      
      // Si hay una actualización de ubicación y queremos historial, lo guardamos en subcolección
      if (emergencyData.location) {
        await this.addLocationHistory(emergencyId, emergencyData.location);
      }
      
      return true;
    } catch (error) {
      logger.error(`❌ Error al guardar emergencia ${emergencyData.id} en Firestore:`, error);
      throw error;
    }
  }

  /**
   * Guarda historial de ubicación como subcolección para optimizar lecturas
   */
  static async addLocationHistory(emergencyId, location) {
    try {
      const historyRef = db.collection('emergencies').doc(emergencyId).collection('locationHistory');
      await historyRef.add({
        ...location,
        timestamp: location.timestamp || new Date().toISOString(),
        serverTimestamp: admin.firestore.FieldValue.serverTimestamp()
      });
    } catch (error) {
      logger.error(`❌ Error al guardar historial de ubicación en Firestore:`, error);
    }
  }

  /**
   * Recupera todas las emergencias activas
   */
  static async getActiveEmergencies() {
    try {
      // Obtenemos todas las que NO estén resueltas o canceladas
      const snapshot = await db.collection('emergencies')
        .where('status', 'in', ['active', 'attending', 'pending_confirmation'])
        .get();
      
      const emergencies = [];
      snapshot.forEach(doc => {
        emergencies.push({ id: doc.id, ...doc.data() });
      });
      return emergencies;
    } catch (error) {
      logger.error('❌ Error al obtener emergencias activas de Firestore:', error);
      throw error;
    }
  }

  /**
   * Obtiene una emergencia por ID
   */
  static async getById(id) {
    try {
      const doc = await db.collection('emergencies').doc(id).get();
      if (!doc.exists) return null;
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      logger.error(`❌ Error al obtener emergencia ${id} de Firestore:`, error);
      throw error;
    }
  }

  /**
   * Actualiza el estado de una emergencia
   */
  static async updateStatus(id, status, extraData = {}) {
    try {
      const docRef = db.collection('emergencies').doc(id);
      await docRef.update({
        status,
        ...extraData,
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      return true;
    } catch (error) {
      logger.error(`❌ Error al actualizar estado de emergencia ${id} en Firestore:`, error);
      throw error;
    }
  }

  /**
   * Guarda una notificación en Firestore
   */
  static async saveNotification(notification) {
    try {
      const id = notification.id || `notif_${Date.now()}`;
      await db.collection('notifications').doc(id).set({
        ...notification,
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
      return true;
    } catch (error) {
      logger.error('❌ Error al guardar notificación en Firestore:', error);
      throw error;
    }
  }

  /**
   * Obtiene todas las emergencias con paginación
   */
  static async getAll(page = 1, limit = 10) {
    try {
      const offset = (page - 1) * limit;
      // Nota: Firestore no tiene offset simple como SQL, usamos limit y manejamos la página.
      // Para una implementación real de paginación infinita se usaría startAfter.
      // Por ahora para compatibilidad con la API actual, traemos los necesarios.
      const snapshot = await db.collection('emergencies')
        .orderBy('activatedAt', 'desc')
        .limit(page * limit)
        .get();
      
      const allDocs = [];
      snapshot.forEach(doc => {
        allDocs.push({ id: doc.id, ...doc.data() });
      });
      
      // Retornar solo el segmento de la página actual
      return allDocs.slice(offset, offset + limit);
    } catch (error) {
      logger.error('❌ Error al obtener emergencias de Firestore:', error);
      throw error;
    }
  }

  /**
   * Obtiene estadísticas rápidas
   */
  static async getStats() {
    try {
      const snapshot = await db.collection('emergencies').get();
      const stats = {
        total: 0,
        active: 0,
        attending: 0,
        pending_confirmation: 0,
        resolved: 0,
        cancelled: 0
      };

      snapshot.forEach(doc => {
        const data = doc.data();
        stats.total++;
        if (stats[data.status] !== undefined) {
          stats[data.status]++;
        }
      });

      return stats;
    } catch (error) {
      logger.error('❌ Error al obtener estadísticas de Firestore:', error);
      throw error;
    }
  }

  /**
   * Métodos para Analíticas (Migrados de EmergencyModel)
   */
  static async getTrends(days = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      const cutoffString = cutoffDate.toISOString();

      const snapshot = await db.collection('emergencies')
        .where('activatedAt', '>=', cutoffString)
        .get();

      const trendsMap = {};
      snapshot.forEach(doc => {
        const e = doc.data();
        const dateKey = new Date(e.activatedAt).toISOString().split('T')[0];
        if (!trendsMap[dateKey]) {
          trendsMap[dateKey] = { date: dateKey, total: 0, active: 0, resolved: 0, cancelled: 0, attending: 0 };
        }
        trendsMap[dateKey].total++;
        if (trendsMap[dateKey][e.status] !== undefined) {
          trendsMap[dateKey][e.status]++;
        }
      });

      return Object.values(trendsMap)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(t => ({
          ...t,
          date: new Date(t.date).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })
        }));
    } catch (error) {
      logger.error('❌ Error en getTrends de Firestore:', error);
      throw error;
    }
  }

  static async getResponseTimes(days = 7) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      const cutoffString = cutoffDate.toISOString();

      const snapshot = await db.collection('emergencies')
        .where('status', '==', 'resolved')
        .where('activatedAt', '>=', cutoffString)
        .get();

      const responseTimesMap = {};
      const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

      snapshot.forEach(doc => {
        const e = doc.data();
        if (e.activatedAt && e.resolvedAt) {
          const dateKey = new Date(e.activatedAt).toISOString().split('T')[0];
          if (!responseTimesMap[dateKey]) {
            responseTimesMap[dateKey] = { sum: 0, count: 0, date: dateKey };
          }
          const start = new Date(e.activatedAt).getTime();
          const end = new Date(e.resolvedAt).getTime();
          responseTimesMap[dateKey].sum += (end - start) / (1000 * 60);
          responseTimesMap[dateKey].count++;
        }
      });

      return Object.values(responseTimesMap)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(r => ({
          day: dayNames[new Date(r.date).getUTCDay()],
          avgResponseTime: Math.round(r.sum / r.count),
          emergencies: r.count,
          date: r.date
        }));
    } catch (error) {
      logger.error('❌ Error en getResponseTimes de Firestore:', error);
      throw error;
    }
  }

  static async getLocationStats(days = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      const cutoffString = cutoffDate.toISOString();

      const snapshot = await db.collection('emergencies')
        .where('activatedAt', '>=', cutoffString)
        .get();

      const locationCounts = {};
      let total = 0;
      snapshot.forEach(doc => {
        const e = doc.data();
        const addr = e.location?.address || {};
        const locName = addr.neighborhood || addr.city || addr.state || 'Ubicación desconocida';
        locationCounts[locName] = (locationCounts[locName] || 0) + 1;
        total++;
      });

      return Object.entries(locationCounts).map(([location, count]) => ({
        location,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100 * 10) / 10 : 0
      })).sort((a, b) => b.count - a.count).slice(0, 10);
    } catch (error) {
      logger.error('❌ Error en getLocationStats de Firestore:', error);
      throw error;
    }
  }

  static async getTriggerTypeStats(days = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);
      const cutoffString = cutoffDate.toISOString();

      const snapshot = await db.collection('emergencies')
        .where('activatedAt', '>=', cutoffString)
        .get();

      const triggerCounts = {};
      let total = 0;
      snapshot.forEach(doc => {
        const e = doc.data();
        const type = e.triggerType || 'Otros';
        triggerCounts[type] = (triggerCounts[type] || 0) + 1;
        total++;
      });

      const triggerNames = {
        'panic_button': 'Botón de Pánico',
        'medical': 'Emergencia Médica',
        'accident': 'Accidente',
        'fire': 'Incendio',
        'theft': 'Robo'
      };
      const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#6b7280'];

      return Object.entries(triggerCounts).map(([type, count], index) => ({
        type: triggerNames[type] || type,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100 * 10) / 10 : 0,
        color: colors[index % colors.length]
      })).sort((a, b) => b.count - a.count);
    } catch (error) {
      logger.error('❌ Error en getTriggerTypeStats de Firestore:', error);
      throw error;
    }
  }

  static async getGeneralStats(days = 30) {
    try {
      const trends = await this.getTrends(days);
      const triggerStats = await this.getTriggerTypeStats(days);
      
      let totalEmergencies = 0;
      let resolvedCount = 0;
      trends.forEach(t => {
        totalEmergencies += t.total;
        resolvedCount += t.resolved;
      });

      const responseTimes = await this.getResponseTimes(days);
      let sumTime = 0;
      let countTime = 0;
      responseTimes.forEach(r => {
        sumTime += (r.avgResponseTime * r.emergencies);
        countTime += r.emergencies;
      });

      return {
        totalEmergencies,
        avgResponseTime: countTime > 0 ? Math.round(sumTime / countTime) : 0,
        resolutionRate: totalEmergencies > 0 ? Math.round((resolvedCount / totalEmergencies) * 100 * 10) / 10 : 0,
        mostCommonTrigger: triggerStats.length > 0 ? triggerStats[0].type : 'N/A'
      };
    } catch (error) {
      logger.error('❌ Error en getGeneralStats de Firestore:', error);
      throw error;
    }
  }

  /**
   * Verifica credenciales de administrador
   */
  static async getAdmin(username) {
    try {
      const snapshot = await db.collection('admins')
        .where('username', '==', username)
        .limit(1)
        .get();
      
      if (snapshot.empty) return null;
      const doc = snapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      logger.error(`❌ Error al obtener admin ${username} de Firestore:`, error);
      throw error;
    }
  }
}

module.exports = FirebaseModel;
