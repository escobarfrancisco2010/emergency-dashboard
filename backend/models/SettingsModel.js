const db = require('../../database');
const logger = require('../services/LoggerService');

class SettingsModel {
  /**
   * Obtiene el valor de una configuración por su clave
   */
  static get(key) {
    return new Promise((resolve) => {
      const sql = 'SELECT value FROM settings WHERE key = ?';
      db.get(sql, [key], (err, row) => {
        if (err) {
          // Si la tabla no existe o hay error, no bloqueamos el sistema
          logger.warn(`⚠️ No se pudo obtener la configuración ${key} (es posible que la tabla no exista aún):`, err.message);
          resolve(null);
        } else {
          try {
            resolve(row ? JSON.parse(row.value) : null);
          } catch (e) {
            resolve(row ? row.value : null);
          }
        }
      });
    });
  }

  /**
   * Guarda o actualiza una configuración
   */
  static set(key, value) {
    return new Promise((resolve, reject) => {
      const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
      const sql = `
        INSERT INTO settings (key, value, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(key) DO UPDATE SET
          value = excluded.value,
          updated_at = CURRENT_TIMESTAMP
      `;

      db.run(sql, [key, stringValue], function (err) {
        if (err) {
          logger.error(`❌ Error al guardar configuración (${key}):`, err);
          reject(err);
        } else {
          resolve(true);
        }
      });
    });
  }

  /**
   * Obtiene todas las configuraciones
   */
  static getAll() {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT key, value FROM settings';
      db.all(sql, [], (err, rows) => {
        if (err) {
          logger.error('❌ Error al obtener configuraciones:', err);
          reject(err);
        } else {
          const settings = {};
          rows.forEach(row => {
            try {
              settings[row.key] = JSON.parse(row.value);
            } catch (e) {
              settings[row.key] = row.value;
            }
          });
          resolve(settings);
        }
      });
    });
  }
}

module.exports = SettingsModel;
