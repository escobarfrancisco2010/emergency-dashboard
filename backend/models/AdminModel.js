const { authDb: db, firebaseAdmin } = require('../config/firebase-config');
const logger = require('../services/LoggerService');

class AdminModel {
  static async findByUsername(username) {
    try {
      const snapshot = await db.collection('admins')
        .where('username', '==', username)
        .limit(1)
        .get();
      
      if (snapshot.empty) return null;
      const doc = snapshot.docs[0];
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      logger.error(`❌ Error al buscar admin por username (${username}) en Firestore:`, error);
      throw error;
    }
  }

  static async findById(id) {
    try {
      const doc = await db.collection('admins').doc(id).get();
      if (!doc.exists) return null;
      return { id: doc.id, ...doc.data() };
    } catch (error) {
      logger.error(`❌ Error al buscar admin por ID (${id}) en Firestore:`, error);
      throw error;
    }
  }

  static async create(username, hashedPassword, role = 'admin') {
    try {
      const docRef = await db.collection('admins').add({
        username,
        password: hashedPassword,
        role,
        createdAt: firebaseAdmin.firestore.FieldValue.serverTimestamp()
      });
      return docRef.id;
    } catch (error) {
      logger.error(`❌ Error al crear admin (${username}) en Firestore:`, error);
      throw error;
    }
  }

  static async getAll() {
    try {
      const snapshot = await db.collection('admins').orderBy('createdAt', 'desc').get();
      return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
      logger.error('❌ Error al obtener todos los admins de Firestore:', error);
      throw error;
    }
  }

  static async update(id, data) {
    try {
      const updateData = { ...data, updatedAt: firebaseAdmin.firestore.FieldValue.serverTimestamp() };
      await db.collection('admins').doc(id).update(updateData);
      
      // Retornar el documento completo actualizado para evitar pérdida de datos en el frontend
      return await this.findById(id);
    } catch (error) {
      logger.error(`❌ Error al actualizar admin (${id}) en Firestore:`, error);
      throw error;
    }
  }

  static async delete(id) {
    try {
      await db.collection('admins').doc(id).delete();
      return true;
    } catch (error) {
      logger.error(`❌ Error al eliminar admin (${id}) de Firestore:`, error);
      throw error;
    }
  }
}

module.exports = AdminModel;
