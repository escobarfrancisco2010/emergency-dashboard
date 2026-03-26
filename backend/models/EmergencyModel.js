const db = require('../../database');
const logger = require('../services/LoggerService');

class EmergencyModel {
  static async saveEmergency(emergency) {
    try {
      const existing = await this.getById(emergency.id);
      if (existing) {
        return await this.update(emergency);
      } else {
        return await this.create(emergency);
      }
    } catch (error) {
      logger.error(`❌ Error at EmergencyModel.saveEmergency (${emergency.id}):`, error);
      throw error;
    }
  }

  static create(emergency) {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO emergencies (
          id, trigger_type, status, activated_at, latitude, longitude, 
          accuracy, address, user_profile, medical_profile, contacts, comments
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const formatDate = (date) => {
        if (!date) return null;
        if (date instanceof Date) return date.toISOString();
        return date;
      };

      const params = [
        emergency.id,
        emergency.triggerType,
        emergency.status,
        formatDate(emergency.activatedAt),
        emergency.location?.latitude,
        emergency.location?.longitude,
        emergency.location?.accuracy,
        JSON.stringify(emergency.location?.address),
        JSON.stringify(emergency.userProfile),
        JSON.stringify(emergency.medicalProfile),
        JSON.stringify(emergency.contacts),
        JSON.stringify(emergency.comments || [])
      ];

      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve(this.lastID);
      });
    });
  }

  static update(emergency) {
    return new Promise((resolve, reject) => {
      const sql = `
        UPDATE emergencies SET
          status = ?,
          last_location_update = ?,
          resolved_at = ?,
          cancelled_at = ?,
          resolution_notes = ?,
          cancellation_reason = ?,
          attended_at = ?,
          attendance_notes = ?,
          attending_operator = ?,
          latitude = ?,
          longitude = ?,
          accuracy = ?,
          address = ?,
          comments = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;

      const formatDate = (date) => {
        if (!date) return null;
        if (date instanceof Date) return date.toISOString();
        return date;
      };

      const params = [
        emergency.status,
        formatDate(emergency.lastLocationUpdate),
        formatDate(emergency.resolvedAt),
        formatDate(emergency.cancelledAt),
        emergency.resolutionNotes,
        emergency.cancellationReason,
        formatDate(emergency.attendingAt),
        emergency.attendanceNotes,
        emergency.assignedOperator,
        emergency.location?.latitude,
        emergency.location?.longitude,
        emergency.location?.accuracy,
        JSON.stringify(emergency.location?.address),
        JSON.stringify(emergency.comments || []),
        emergency.id
      ];

      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }

  static getActive() {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT * FROM emergencies 
        WHERE status = 'active' 
        ORDER BY activated_at DESC
      `;
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else resolve(rows.map(row => this.parse(row)));
      });
    });
  }

  static getActiveEmergencies() {
    return this.getActive();
  }

  static getAll(page = 1, limit = 10) {
    return new Promise((resolve, reject) => {
      const offset = (page - 1) * limit;
      const sql = `
        SELECT * FROM emergencies 
        ORDER BY activated_at DESC
        LIMIT ? OFFSET ?
      `;
      db.all(sql, [limit, offset], (err, rows) => {
        if (err) reject(err);
        else resolve(rows.map(row => this.parse(row)));
      });
    });
  }

  static getById(id) {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM emergencies WHERE id = ?';
      db.get(sql, [id], (err, row) => {
        if (err) reject(err);
        else resolve(row ? this.parse(row) : null);
      });
    });
  }

  static saveLocationHistory(emergencyId, location) {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO location_history (
          emergency_id, latitude, longitude, accuracy, address
        ) VALUES (?, ?, ?, ?, ?)
      `;
      const params = [
        emergencyId,
        location.latitude,
        location.longitude,
        location.accuracy,
        JSON.stringify(location.address)
      ];
      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve(this.lastID);
      });
    });
  }

  static getStats() {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN status = 'attending' THEN 1 ELSE 0 END) as attending,
          SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved,
          SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
        FROM emergencies
      `;
      db.get(sql, [], (err, row) => {
        if (err) reject(err);
        else resolve({
          total: row.total || 0,
          active: row.active || 0,
          attending: row.attending || 0,
          resolved: row.resolved || 0,
          cancelled: row.cancelled || 0
        });
      });
    });
  }

  static countByUserId(userId, dni = null) {
    return new Promise((resolve, reject) => {
      let conditions = ["json_extract(user_profile, '$.id') = ?"];
      let params = [userId];

      if (dni) {
        conditions.push("json_extract(user_profile, '$.dni') = ?");
        params.push(dni);
      }

      const sql = `
        SELECT COUNT(*) as count 
        FROM emergencies 
        WHERE ${conditions.join(' OR ')}
      `;
      
      db.get(sql, params, (err, row) => {
        if (err) {
          logger.error(`❌ SQLite count error for ${userId}/${dni}:`, err);
          // Fallback LIKE search
          const fallbackSql = `SELECT COUNT(*) as count FROM emergencies WHERE user_profile LIKE '%' || ? || '%' ${dni ? "OR user_profile LIKE '%' || ? || '%'" : ""}`;
          const fallbackParams = dni ? [userId, dni] : [userId];
          db.get(fallbackSql, fallbackParams, (err2, row2) => {
            if (err2) resolve(0);
            else {
              resolve(row2.count || 0);
            }
          });
        } else {
          resolve(row.count || 0);
        }
      });
    });
  }

  // Analytics methods
  static getTrends(days = 30) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          DATE(activated_at) as date,
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved,
          SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
          SUM(CASE WHEN status = 'attending' THEN 1 ELSE 0 END) as attending
        FROM emergencies 
        WHERE activated_at >= datetime('now', '-${days} days')
        GROUP BY DATE(activated_at)
        ORDER BY date DESC
        LIMIT ${days}
      `;
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else {
          const trends = rows.map(row => ({
            date: new Date(row.date).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }),
            total: row.total || 0,
            active: row.active || 0,
            resolved: row.resolved || 0,
            cancelled: row.cancelled || 0,
            attending: row.attending || 0
          }));
          resolve(trends.reverse());
        }
      });
    });
  }

  static getResponseTimes(days = 7) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          strftime('%w', activated_at) as day_of_week,
          strftime('%Y-%m-%d', activated_at) as date,
          AVG(
            CASE 
              WHEN resolved_at IS NOT NULL THEN 
                (julianday(resolved_at) - julianday(activated_at)) * 24 * 60
              ELSE NULL 
            END
          ) as avg_response_time,
          COUNT(*) as emergencies
        FROM emergencies 
        WHERE activated_at >= datetime('now', '-${days} days')
          AND resolved_at IS NOT NULL
        GROUP BY DATE(activated_at)
        ORDER BY date DESC
        LIMIT ${days}
      `;
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else {
          const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
          const responseTimes = rows.map(row => ({
            day: dayNames[row.day_of_week] || 'N/A',
            avgResponseTime: Math.round(row.avg_response_time || 0),
            emergencies: row.emergencies || 0,
            date: row.date
          }));
          resolve(responseTimes.reverse());
        }
      });
    });
  }

  static getLocationStats(days = 30) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          COALESCE(
            JSON_EXTRACT(address, '$.neighborhood'),
            JSON_EXTRACT(address, '$.city'),
            JSON_EXTRACT(address, '$.state'),
            'Ubicación desconocida'
          ) as location,
          COUNT(*) as count
        FROM emergencies 
        WHERE activated_at >= datetime('now', '-${days} days')
          AND address IS NOT NULL
        GROUP BY location
        ORDER BY count DESC
        LIMIT 10
      `;
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else {
          const total = rows.reduce((sum, row) => sum + row.count, 0);
          resolve(rows.map(row => ({
            location: row.location || 'Ubicación desconocida',
            count: row.count || 0,
            percentage: total > 0 ? Math.round((row.count / total) * 100 * 10) / 10 : 0
          })));
        }
      });
    });
  }

  static getTriggerTypeStats(days = 30) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          CASE 
            WHEN trigger_type = 'panic_button' THEN 'Botón de Pánico'
            WHEN trigger_type = 'medical' THEN 'Emergencia Médica'
            WHEN trigger_type = 'accident' THEN 'Accidente'
            WHEN trigger_type = 'fire' THEN 'Incendio'
            WHEN trigger_type = 'theft' THEN 'Robo'
            ELSE 'Otros'
          END as type,
          COUNT(*) as count
        FROM emergencies 
        WHERE activated_at >= datetime('now', '-${days} days')
        GROUP BY trigger_type
        ORDER BY count DESC
      `;
      db.all(sql, [], (err, rows) => {
        if (err) reject(err);
        else {
          const total = rows.reduce((sum, row) => sum + row.count, 0);
          const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#6b7280'];
          resolve(rows.map((row, index) => ({
            type: row.type || 'Otros',
            count: row.count || 0,
            percentage: total > 0 ? Math.round((row.count / total) * 100 * 10) / 10 : 0,
            color: colors[index % colors.length]
          })));
        }
      });
    });
  }

  static getGeneralStats(days = 30) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          COUNT(*) as totalEmergencies,
          AVG(
            CASE 
              WHEN resolved_at IS NOT NULL THEN 
                (julianday(resolved_at) - julianday(activated_at)) * 24 * 60
              ELSE NULL 
            END
          ) as avgResponseTime,
          (
            SELECT COUNT(*) * 100.0 / NULLIF(
              (SELECT COUNT(*) FROM emergencies 
               WHERE activated_at >= datetime('now', '-${days} days')), 0
            )
            FROM emergencies 
            WHERE activated_at >= datetime('now', '-${days} days')
              AND status = 'resolved'
          ) as resolutionRate,
          (
            SELECT trigger_type
            FROM emergencies 
            WHERE activated_at >= datetime('now', '-${days} days')
            GROUP BY trigger_type
            ORDER BY COUNT(*) DESC
            LIMIT 1
          ) as mostCommonTrigger
        FROM emergencies 
        WHERE activated_at >= datetime('now', '-${days} days')
      `;
      db.get(sql, [], (err, row) => {
        if (err) reject(err);
        else {
          const triggerTypeNames = {
            'panic_button': 'Botón de Pánico',
            'medical': 'Emergencia Médica',
            'accident': 'Accidente',
            'fire': 'Incendio',
            'theft': 'Robo'
          };
          resolve({
            totalEmergencies: row?.totalEmergencies || 0,
            avgResponseTime: Math.round(row?.avgResponseTime || 0),
            resolutionRate: Math.round((row?.resolutionRate || 0) * 10) / 10,
            mostCommonTrigger: triggerTypeNames[row?.mostCommonTrigger] || 'N/A'
          });
        }
      });
    });
  }

  static parse(row) {
    return {
      id: row.id,
      triggerType: row.trigger_type,
      status: row.status,
      activatedAt: row.activated_at,
      lastLocationUpdate: row.last_location_update,
      resolvedAt: row.resolved_at,
      cancelledAt: row.cancelled_at,
      resolutionNotes: row.resolution_notes,
      cancellationReason: row.cancellation_reason,
      attendingAt: row.attended_at,
      attendanceNotes: row.attendance_notes,
      assignedOperator: row.attending_operator,
      location: {
        latitude: row.latitude,
        longitude: row.longitude,
        accuracy: row.accuracy,
        address: row.address ? JSON.parse(row.address) : null
      },
      userProfile: row.user_profile ? JSON.parse(row.user_profile) : null,
      medicalProfile: row.medical_profile ? JSON.parse(row.medical_profile) : null,
      contacts: row.contacts ? JSON.parse(row.contacts) : null,
      comments: row.comments ? JSON.parse(row.comments) : []
    };
  }

  static deleteAll() {
    return new Promise((resolve, reject) => {
      db.serialize(() => {
        db.run('DELETE FROM location_history', (err) => {
          if (err) return reject(err);
        });
        db.run('DELETE FROM emergencies', (err) => {
          if (err) reject(err);
          else resolve(true);
        });
      });
    });
  }
}

module.exports = EmergencyModel;
