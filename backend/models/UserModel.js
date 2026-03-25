const { authDb: db, firebaseAdmin } = require('../config/firebase-config');
const logger = require('../services/LoggerService');

class UserModel {
  static async findById(id) {
    try {
      const doc = await db.collection('users').doc(id).get();
      if (!doc.exists) return null;
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      logger.error(`❌ Error al buscar usuario móvil por ID (${id}) en Firestore:`, error);
      throw error;
    }
  }

  static async getAll() {
    try {
      // Los usuarios móviles suelen tener perfiles más complejos, traemos los más recientes
      const snapshot = await db.collection('users').limit(100).get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      logger.error('❌ Error al obtener todos los usuarios móviles de Firestore:', error);
      throw error;
    }
  }

  static async update(id, data) {
    try {
      const updateData = { 
        ...data, 
        updatedAt: firebaseAdmin.firestore.FieldValue.serverTimestamp() 
      };
      await db.collection('users').doc(id).update(updateData);
      return await this.findById(id);
    } catch (error) {
      logger.error(`❌ Error al actualizar usuario móvil (${id}) en Firestore:`, error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      await db.collection('users').doc(id).delete();
      return true;
    } catch (error) {
      logger.error(`❌ Error al eliminar usuario móvil (${id}) de Firestore:`, error);
      throw error;
    }
  }
}

module.exports = UserModel;
