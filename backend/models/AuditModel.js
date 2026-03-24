const { db, admin } = require('../config/firebase-config');
const sqliteDb = require('../../database');
const logger = require('../services/LoggerService');
const SettingsModel = require('./SettingsModel');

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
        success: logData.success !== undefined ? logData.success : true
      };

      return new Promise((resolve, reject) => {
        const sql = `
          INSERT INTO audit_logs (id, user_id, username, action, resource, details, success, ip_address, timestamp)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
          id,
          logToSave.userId || null,
          logToSave.username || null,
          logToSave.action,
          logToSave.resource,
          logToSave.details || null,
          logToSave.success ? 1 : 0,
          logToSave.ipAddress || null,
          logToSave.timestamp
        ];
        
        sqliteDb.run(sql, params, function (err) {
          if (err) {
            logger.error('❌ Error al crear log de auditoría en SQLite:', err);
            reject(err);
          } else {
            resolve({ id, ...logToSave });
          }
        });
      });
    } catch (error) {
      logger.error('❌ Error general al crear log de auditoría:', error);
      throw error;
    }
  }

  /**
   * Obtiene logs con filtros y paginación desde SQLite
   * @param {Object} filters Filtros (userId, action, resource, success, dateFrom, dateTo)
   * @param {number} limit Cantidad de registros
   * @param {number} page Página (conceptualmente, para offset)
   */
  static async getAll(filters = {}, limit = 50, page = 1) {
    try {
      const offset = (page - 1) * limit;

      return new Promise((resolve, reject) => {
        let sql = 'SELECT * FROM audit_logs WHERE 1=1';
        const params = [];

        if (filters.userId) {
          sql += ' AND user_id = ?';
          params.push(filters.userId);
        }
        if (filters.action) {
          sql += ' AND action = ?';
          params.push(filters.action);
        }
        if (filters.resource) {
          sql += ' AND resource = ?';
          params.push(filters.resource);
        }
        if (filters.success !== undefined && filters.success !== 'all') {
          const successVal = (filters.success === 'true' || filters.success === true) ? 1 : 0;
          sql += ' AND success = ?';
          params.push(successVal);
        }
        if (filters.dateFrom) {
          sql += ' AND timestamp >= ?';
          params.push(new Date(filters.dateFrom).toISOString());
        }
        if (filters.dateTo) {
          sql += ' AND timestamp <= ?';
          params.push(new Date(filters.dateTo).toISOString());
        }

        sql += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        sqliteDb.all(sql, params, (err, rows) => {
          if (err) {
            logger.error('❌ Error al obtener logs de auditoría de SQLite:', err);
            reject(err);
          } else {
            resolve(rows.map(row => ({
              id: row.id,
              userId: row.user_id,
              username: row.username,
              action: row.action,
              resource: row.resource,
              details: row.details,
              success: !!row.success,
              ipAddress: row.ip_address,
              timestamp: row.timestamp
            })));
          }
        });
      });
    } catch (error) {
      logger.error('❌ Error general al obtener logs de auditoría:', error);
      throw error;
    }
  }

  /**
   * Obtiene estadísticas rápidas de auditoría desde SQLite
   */
  static async getStats() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayIso = today.toISOString();

      return new Promise((resolve, reject) => {
        const sqlTotal = 'SELECT COUNT(*) as count FROM audit_logs';
        const sqlToday = 'SELECT COUNT(*) as count FROM audit_logs WHERE timestamp >= ?';
        const sqlFailed = 'SELECT COUNT(*) as count FROM audit_logs WHERE success = 0';

        sqliteDb.get(sqlTotal, [], (err, rowTotal) => {
          if (err) return reject(err);
          sqliteDb.get(sqlToday, [todayIso], (err, rowToday) => {
            if (err) return reject(err);
            sqliteDb.get(sqlFailed, [], (err, rowFailed) => {
              if (err) return reject(err);

              const total = rowTotal.count || 0;
              const failedCount = rowFailed.count || 0;
              resolve({
                total,
                today: rowToday.count || 0,
                failed: failedCount,
                success: total - failedCount
              });
            });
          });
        });
      });
    } catch (error) {
      logger.error('❌ Error general al obtener estadísticas de auditoría:', error);
      return { total: 0, today: 0, failed: 0, success: 0 };
    }
  }
}

module.exports = AuditModel;
