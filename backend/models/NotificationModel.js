const db = require('../../database');

class NotificationModel {
  static create(notification) {
    return new Promise((resolve, reject) => {
      const id = notification.id || Math.random().toString(36).substr(2, 9);
      const sql = `
        INSERT INTO notifications (
          id, type, title, message, emergency_id, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?)
      `;

      const params = [
        id,
        notification.type,
        notification.title,
        notification.message,
        notification.emergency_id || notification.emergency?.id || null,
        notification.timestamp || new Date().toISOString()
      ];

      db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve(id);
      });
    });
  }

  static getAll(limit = 50) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT n.*, e.id as e_id, e.trigger_type, e.user_profile, e.latitude, e.longitude, e.accuracy, e.address, e.status as e_status, e.activated_at
        FROM notifications n
        LEFT JOIN emergencies e ON n.emergency_id = e.id
        ORDER BY n.timestamp DESC
        LIMIT ?
      `;

      db.all(sql, [limit], (err, rows) => {
        if (err) reject(err);
        else {
          const notifications = rows.map(row => ({
            id: row.id,
            type: row.type,
            title: row.title,
            message: row.message,
            timestamp: row.timestamp,
            is_read: !!row.is_read,
            emergency: row.emergency_id ? {
              id: row.e_id,
              triggerType: row.trigger_type,
              status: row.e_status,
              activatedAt: row.activated_at,
              userProfile: row.user_profile ? JSON.parse(row.user_profile) : null,
              location: {
                latitude: row.latitude,
                longitude: row.longitude,
                accuracy: row.accuracy,
                address: row.address ? JSON.parse(row.address) : null
              }
            } : null
          }));
          resolve(notifications);
        }
      });
    });
  }

  static markAllRead() {
    return new Promise((resolve, reject) => {
      db.run("UPDATE notifications SET is_read = 1", [], function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }

  static clear() {
    return new Promise((resolve, reject) => {
      db.run("DELETE FROM notifications", [], function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }
}

module.exports = NotificationModel;
