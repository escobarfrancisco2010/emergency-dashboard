const { db, authDb, admin } = require('../config/firebase-config');
const logger = require('../services/LoggerService');
const config = require('../config/app-config');

class FirebaseModel {
  /**
   * Guarada o actualiza una emergencia en Firestore
   */
  static async saveEmergency(emergencyData) {
    try {
      const emergencyId = emergencyData.id;
      if (!emergencyId) throw new Error('ID de emergencia requerido');
      
      const docRef = db.collection(config.collections.emergencies).doc(emergencyId);
      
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
      const historyRef = db.collection(config.collections.emergencies).doc(emergencyId).collection(config.collections.locationHistory);
      await historyRef.add({
        ...location,
        timestamp: location.timestamp || new Date(),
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
      const snapshot = await db.collection(config.collections.emergencies)
        .where('status', 'in', config.emergency.validStatuses.slice(0, 3))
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
      const doc = await db.collection(config.collections.emergencies).doc(id).get();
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
      const docRef = db.collection(config.collections.emergencies).doc(id);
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
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24); // 24h desde ahora
      
      await db.collection(config.collections.notifications).doc(id).set({
        ...notification,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        expiresAt: admin.firestore.Timestamp.fromDate(expiresAt)
      });
      return true;
    } catch (error) {
      logger.error('❌ Error al guardar notificación en Firestore:', error);
      throw error;
    }
  }

  /**
   * Obtiene todas las emergencias con paginación y filtros
   */
  static async getAll(page = 1, limit = 10, filters = {}) {
    try {
      let query = db.collection(config.collections.emergencies);

      // Aplicar filtro de estado
      if (filters.status && filters.status !== 'all') {
        query = query.where('status', '==', filters.status);
      }

      // Aplicar filtros de fecha
      if (filters.startDate) {
        query = query.where('activatedAt', '>=', filters.startDate);
      }
      if (filters.endDate) {
        // Asegurar que incluya todo el día final si no tiene componente de tiempo
        const endDateTime = (filters.endDate.length <= 10) ? `${filters.endDate}T23:59:59.999Z` : filters.endDate;
        query = query.where('activatedAt', '<=', endDateTime);
      }

      // Ordenamiento
      const sortField = filters.sortBy === 'date' ? 'activatedAt' : filters.sortBy || 'activatedAt';
      const sortDirection = filters.sortOrder || 'desc';
      
      // Nota: Si hay filtros de rango y ordenamiento por campo distinto, Firestore requiere índices compuestos.
      query = query.orderBy(sortField, sortDirection);

      const offset = (page - 1) * limit;
      
      // Traemos un poco más si hay searchTerm para filtrar en memoria eficientemente
      // Si el dataset es muy grande, esto debería ser una búsqueda externa (Algolia/Typesense)
      const fetchLimit = filters.searchTerm ? 1000 : page * limit;
      const snapshot = await query.limit(fetchLimit).get();
      
      let allDocs = [];
      snapshot.forEach(doc => {
        allDocs.push({ id: doc.id, ...doc.data() });
      });
      
      // Aplicar búsqueda en memoria si es necesario
      if (filters.searchTerm) {
        const term = filters.searchTerm.toLowerCase();
        allDocs = allDocs.filter(e => 
          e.id.toLowerCase().includes(term) ||
          (e.userProfile?.fullName || '').toLowerCase().includes(term) ||
          (e.userProfile?.firstName || '').toLowerCase().includes(term) ||
          (e.userProfile?.lastName || '').toLowerCase().includes(term) ||
          (e.userProfile?.phone || '').toLowerCase().includes(term) ||
          (e.location?.address?.fullAddress || '').toLowerCase().includes(term) ||
          (e.location?.address?.street || '').toLowerCase().includes(term)
        );
      }

      // Retornar solo el segmento de la página actual
      return allDocs.slice(offset, offset + limit);
    } catch (error) {
      logger.error('❌ Error al obtener emergencias de Firestore con filtros:', error);
      // Si falla por falta de índice, logueamos el error completo para capturar el link de creación
      if (error.code === 9) { // FAILED_PRECONDITION
        logger.error('👉 FALTA ÍNDICE COMPUESTO EN FIRESTORE. Revisa el link en los logs de error detallados.');
      }
      throw error;
    }
  }

  /**
   * Obtiene estadísticas rápidas
   */
  static async getStats() {
    try {
      const snapshot = await db.collection(config.collections.emergencies).get();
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
        
        // Solo contar si tiene una ubicación válida con coordenadas
        // Esto previene discrepancias con el mapa que también filtra por coordenadas
        const hasValidLocation = data.location && 
                                typeof data.location.latitude === 'number' && 
                                typeof data.location.longitude === 'number';
        
        if (!hasValidLocation) return;
        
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

      const snapshot = await db.collection(config.collections.emergencies)
        .where('activatedAt', '>=', cutoffDate)
        .get();

      const trendsMap = {};
      snapshot.forEach(doc => {
        const e = doc.data();
        const actDate = e.activatedAt?.toDate ? e.activatedAt.toDate() : new Date(e.activatedAt || Date.now());
        const dateKey = actDate.toISOString().split('T')[0];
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

      const snapshot = await db.collection(config.collections.emergencies)
        .where('status', '==', config.emergency.validStatuses[3])
        .where('activatedAt', '>=', cutoffDate)
        .get();

      const responseTimesMap = {};
      const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

      snapshot.forEach(doc => {
        const e = doc.data();
        if (e.activatedAt && e.resolvedAt) {
          const actDate = e.activatedAt.toDate ? e.activatedAt.toDate() : new Date(e.activatedAt);
          const resDate = e.resolvedAt.toDate ? e.resolvedAt.toDate() : new Date(e.resolvedAt);

          const dateKey = actDate.toISOString().split('T')[0];
          if (!responseTimesMap[dateKey]) {
            responseTimesMap[dateKey] = { sum: 0, count: 0, date: dateKey };
          }
          const start = actDate.getTime();
          const end = resDate.getTime();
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

      const snapshot = await db.collection(config.collections.emergencies)
        .where('activatedAt', '>=', cutoffDate)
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

      const snapshot = await db.collection(config.collections.emergencies)
        .where('activatedAt', '>=', cutoffDate)
        .get();

      const triggerCounts = {};
      let total = 0;
      snapshot.forEach(doc => {
        const e = doc.data();
        const type = e.triggerType || 'Otros';
        triggerCounts[type] = (triggerCounts[type] || 0) + 1;
        total++;
      });

      const triggerNames = config.triggerNames;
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
      const snapshot = await db.collection(config.collections.admins)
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

  /**
   * Cuenta cuántas emergencias tiene un usuario por su ID
   */
  static async countByUserId(userId, dni = null) {
    try {
      const emergenciesRef = authDb.collection(config.collections.emergencies);
      
      const queries = [
        emergenciesRef.where('userProfile.id', '==', userId).get()
      ];

      if (dni) {
        queries.push(emergenciesRef.where('userProfile.dni', '==', dni).get());
      }

    const snapshots = await Promise.all(queries);
    
    const uniqueIds = new Set();
    snapshots.forEach((snapshot) => {
      snapshot.forEach(doc => uniqueIds.add(doc.id));
    });

    return uniqueIds.size;
    } catch (error) {
      logger.error(`❌ Error al contar emergencias para usuario ${userId}/${dni} en Firestore (Mandatory):`, error);
      return 0; // Fallback seguro
    }
  }

  /**
   * Actualiza los contadores globales atómicamente
   */
  static async updateGlobalStats(statsUpdate) {
    try {
      const statsRef = db.collection('stats').doc('global');
      const updateData = {};
      
      for (const [key, value] of Object.entries(statsUpdate)) {
        updateData[key] = admin.firestore.FieldValue.increment(value);
      }
      
      await statsRef.set(updateData, { merge: true });
      return true;
    } catch (error) {
      logger.error('❌ Error al actualizar estadísticas globales en Firestore:', error);
      return false;
    }
  }

  /**
   * Obtiene los contadores globales
   */
  static async getGlobalStats() {
    try {
      const doc = await db.collection('stats').doc('global').get();
      if (!doc.exists) return null;
      return doc.data();
    } catch (error) {
      logger.error('❌ Error al obtener estadísticas globales de Firestore:', error);
      return null;
    }
  }
}

module.exports = FirebaseModel;
