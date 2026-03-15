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
      const snapshot = await db.collection('emergencies')
        .where('status', '==', 'active')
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
