const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class EmergencyDatabase {
  constructor() {
    this.dbPath = path.join(__dirname, 'emergencies.db');
    this.db = null;
    this.init();
  }

  init() {
    this.db = new sqlite3.Database(this.dbPath, (err) => {
      if (err) {
        console.error('❌ Error conectando a la base de datos:', err.message);
      } else {
        console.log('✅ Base de datos SQLite conectada:', this.dbPath);
        this.createTables();
      }
    });
  }

  createTables() {
    const createEmergenciesTable = `
      CREATE TABLE IF NOT EXISTS emergencies (
        id TEXT PRIMARY KEY,
        trigger_type TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        activated_at TEXT NOT NULL,
        last_location_update TEXT,
        resolved_at TEXT,
        cancelled_at TEXT,
        resolution_notes TEXT,
        cancellation_reason TEXT,
        attended_at TEXT,
        attendance_notes TEXT,
        attending_operator TEXT,
        latitude REAL,
        longitude REAL,
        accuracy REAL,
        address TEXT,
        user_profile TEXT,
        medical_profile TEXT,
        contacts TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      )
    `;

    const createLocationHistoryTable = `
      CREATE TABLE IF NOT EXISTS location_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        emergency_id TEXT NOT NULL,
        latitude REAL,
        longitude REAL,
        accuracy REAL,
        address TEXT,
        timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (emergency_id) REFERENCES emergencies (id)
      )
    `;

    const createNotificationsTable = `
      CREATE TABLE IF NOT EXISTS notifications (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        emergency_id TEXT,
        timestamp TEXT NOT NULL,
        is_read INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (emergency_id) REFERENCES emergencies (id)
      )
    `;

    this.db.run(createEmergenciesTable, (err) => {
      if (err) {
        console.error('❌ Error creando tabla emergencias:', err.message);
      } else {
        console.log('✅ Tabla emergencias creada/verificada');
        // Agregar columnas faltantes si no existen
        this.addMissingColumns();
      }
    });

    this.db.run(createLocationHistoryTable, (err) => {
      if (err) {
        console.error('❌ Error creando tabla historial de ubicación:', err.message);
      } else {
        console.log('✅ Tabla historial de ubicación creada/verificada');
      }
    });

    this.db.run(createNotificationsTable, (err) => {
      if (err) {
        console.error('❌ Error creando tabla notificaciones:', err.message);
      } else {
        console.log('✅ Tabla notificaciones creada/verificada');
      }
    });
  }

  // Agregar columnas faltantes a las tablas
  addMissingColumns() {
    // Columnas para emergencies
    const emergencyColumns = [
      { name: 'attended_at', type: 'TEXT' },
      { name: 'attendance_notes', type: 'TEXT' },
      { name: 'attending_operator', type: 'TEXT' },
      { name: 'medical_profile', type: 'TEXT' },
      { name: 'comments', type: 'TEXT' }
    ];

    // Verificar tabla emergencies
    this.db.all("PRAGMA table_info(emergencies)", (err, rows) => {
      if (err) return;
      const existing = rows.map(row => row.name);
      emergencyColumns.forEach(col => {
        if (!existing.includes(col.name)) {
          this.db.run(`ALTER TABLE emergencies ADD COLUMN ${col.name} ${col.type}`);
        }
      });
    });

    // Verificar tabla notifications (asegurar compatibilidad con joins)
    this.db.all("PRAGMA table_info(notifications)", (err, rows) => {
      if (err) return;
      const existing = rows.map(row => row.name);
      if (!existing.includes('emergency_id')) {
        this.db.run(`ALTER TABLE notifications ADD COLUMN emergency_id TEXT`);
      }
      if (!existing.includes('is_read')) {
        this.db.run(`ALTER TABLE notifications ADD COLUMN is_read INTEGER DEFAULT 0`);
      }
    });
  }

  // Crear nueva emergencia
  createEmergency(emergency) {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO emergencies (
          id, trigger_type, status, activated_at, latitude, longitude, 
          accuracy, address, user_profile, medical_profile, contacts, comments
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const params = [
        emergency.id,
        emergency.triggerType,
        emergency.status,
        emergency.activatedAt,
        emergency.location?.latitude,
        emergency.location?.longitude,
        emergency.location?.accuracy,
        JSON.stringify(emergency.location?.address),
        JSON.stringify(emergency.userProfile),
        JSON.stringify(emergency.medicalProfile),
        JSON.stringify(emergency.contacts),
        JSON.stringify(emergency.comments || [])
      ];

      this.db.run(sql, params, function (err) {
        if (err) {
          console.error('❌ Error creando emergencia:', err.message);
          reject(err);
        } else {
          console.log('✅ Emergencia guardada en BD:', emergency.id);
          resolve(this.lastID);
        }
      });
    });
  }

  // Actualizar emergencia
  updateEmergency(emergency) {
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

      const params = [
        emergency.status,
        emergency.lastLocationUpdate,
        emergency.resolvedAt,
        emergency.cancelledAt,
        emergency.resolutionNotes,
        emergency.cancellationReason,
        emergency.attendingAt,
        emergency.attendanceNotes,
        emergency.assignedOperator,
        emergency.location?.latitude,
        emergency.location?.longitude,
        emergency.location?.accuracy,
        JSON.stringify(emergency.location?.address),
        JSON.stringify(emergency.comments || []),
        emergency.id
      ];

      this.db.run(sql, params, function (err) {
        if (err) {
          console.error('❌ Error actualizando emergencia:', err.message);
          reject(err);
        } else {
          console.log('✅ Emergencia actualizada en BD:', emergency.id);
          resolve(this.changes);
        }
      });
    });
  }

  // Obtener todas las emergencias activas
  getActiveEmergencies() {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT * FROM emergencies 
        WHERE status = 'active' 
        ORDER BY activated_at DESC
      `;

      this.db.all(sql, [], (err, rows) => {
        if (err) {
          console.error('❌ Error obteniendo emergencias activas:', err.message);
          reject(err);
        } else {
          const emergencies = rows.map(row => this.parseEmergencyFromDB(row));
          console.log('✅ Emergencias activas cargadas de BD:', emergencies.length);
          resolve(emergencies);
        }
      });
    });
  }

  // Obtener todas las emergencias (para historial)
  getAllEmergencies() {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT * FROM emergencies 
        ORDER BY activated_at DESC
      `;

      this.db.all(sql, [], (err, rows) => {
        if (err) {
          console.error('❌ Error obteniendo todas las emergencias:', err.message);
          reject(err);
        } else {
          const emergencies = rows.map(row => this.parseEmergencyFromDB(row));
          console.log('✅ Todas las emergencias cargadas de BD:', emergencies.length);
          resolve(emergencies);
        }
      });
    });
  }

  // Obtener emergencia por ID
  getEmergencyById(id) {
    return new Promise((resolve, reject) => {
      const sql = 'SELECT * FROM emergencies WHERE id = ?';

      this.db.get(sql, [id], (err, row) => {
        if (err) {
          console.error('❌ Error obteniendo emergencia:', err.message);
          reject(err);
        } else {
          const emergency = row ? this.parseEmergencyFromDB(row) : null;
          resolve(emergency);
        }
      });
    });
  }

  // Guardar historial de ubicación
  saveLocationHistory(emergencyId, location) {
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

      this.db.run(sql, params, function (err) {
        if (err) {
          console.error('❌ Error guardando historial de ubicación:', err.message);
          reject(err);
        } else {
          console.log('✅ Historial de ubicación guardado');
          resolve(this.lastID);
        }
      });
    });
  }

  // =============================================
  // MÉTODOS DE NOTIFICACIONES
  // =============================================

  // Guardar nueva notificación
  createNotification(notification) {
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

      this.db.run(sql, params, function (err) {
        if (err) {
          console.error('❌ Error guardando notificación en DB:', err.message);
          console.error('Data intentada:', { id, type: notification.type, emergency_id: params[4] });
          reject(err);
        } else {
          console.log(`✅ Notificación persistida exitosamente: ${id} (${notification.type})`);
          resolve(id);
        }
      });
    });
  }

  // Obtener historial de notificaciones
  getNotifications(limit = 50) {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT n.*, e.id as e_id, e.trigger_type, e.user_profile, e.latitude, e.longitude, e.accuracy, e.address, e.status as e_status, e.activated_at
        FROM notifications n
        LEFT JOIN emergencies e ON n.emergency_id = e.id
        ORDER BY n.timestamp DESC
        LIMIT ?
      `;

      this.db.all(sql, [limit], (err, rows) => {
        if (err) {
          console.error('❌ Error obteniendo notificaciones:', err.message);
          reject(err);
        } else {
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

  // Marcar todas como leídas
  markAllNotificationsRead() {
    return new Promise((resolve, reject) => {
      this.db.run("UPDATE notifications SET is_read = 1", [], function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }

  // Limpiar historial de notificaciones
  clearNotifications() {
    return new Promise((resolve, reject) => {
      this.db.run("DELETE FROM notifications", [], function (err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }

  // Obtener estadísticas
  getStats() {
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

      this.db.get(sql, [], (err, row) => {
        if (err) {
          console.error('❌ Error obteniendo estadísticas:', err.message);
          reject(err);
        } else {
          resolve({
            total: row.total || 0,
            active: row.active || 0,
            attending: row.attending || 0,
            resolved: row.resolved || 0,
            cancelled: row.cancelled || 0
          });
        }
      });
    });
  }

  // Parsear emergencia desde la base de datos
  parseEmergencyFromDB(row) {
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

  // =============================================
  // MÉTODOS DE ANALÍTICAS
  // =============================================

  // Obtener tendencias de emergencias por período
  getEmergencyTrends(days = 30) {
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

      this.db.all(sql, [], (err, rows) => {
        if (err) {
          console.error('❌ Error obteniendo tendencias:', err.message);
          reject(err);
        } else {
          const trends = rows.map(row => ({
            date: new Date(row.date).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }),
            total: row.total || 0,
            active: row.active || 0,
            resolved: row.resolved || 0,
            cancelled: row.cancelled || 0,
            attending: row.attending || 0
          }));
          console.log(`✅ Tendencias obtenidas para ${days} días:`, trends.length, 'registros');
          resolve(trends.reverse()); // Orden cronológico
        }
      });
    });
  }

  // Obtener tiempos de respuesta promedio
  getResponseTimes(days = 7) {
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

      this.db.all(sql, [], (err, rows) => {
        if (err) {
          console.error('❌ Error obteniendo tiempos de respuesta:', err.message);
          reject(err);
        } else {
          const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
          const responseTimes = rows.map(row => ({
            day: dayNames[row.day_of_week] || 'N/A',
            avgResponseTime: Math.round(row.avg_response_time || 0),
            emergencies: row.emergencies || 0,
            date: row.date
          }));
          console.log(`✅ Tiempos de respuesta obtenidos para ${days} días:`, responseTimes.length, 'registros');
          resolve(responseTimes.reverse());
        }
      });
    });
  }

  // Obtener estadísticas de ubicaciones
  getLocationStats(days = 30) {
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

      this.db.all(sql, [], (err, rows) => {
        if (err) {
          console.error('❌ Error obteniendo estadísticas de ubicaciones:', err.message);
          reject(err);
        } else {
          const total = rows.reduce((sum, row) => sum + row.count, 0);
          const locations = rows.map(row => ({
            location: row.location || 'Ubicación desconocida',
            count: row.count || 0,
            percentage: total > 0 ? Math.round((row.count / total) * 100 * 10) / 10 : 0
          }));
          console.log(`✅ Estadísticas de ubicaciones obtenidas para ${days} días:`, locations.length, 'ubicaciones');
          resolve(locations);
        }
      });
    });
  }

  // Obtener estadísticas de tipos de emergencia
  getTriggerTypeStats(days = 30) {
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

      this.db.all(sql, [], (err, rows) => {
        if (err) {
          console.error('❌ Error obteniendo tipos de emergencia:', err.message);
          reject(err);
        } else {
          const total = rows.reduce((sum, row) => sum + row.count, 0);
          const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#6b7280'];

          const triggerTypes = rows.map((row, index) => ({
            type: row.type || 'Otros',
            count: row.count || 0,
            percentage: total > 0 ? Math.round((row.count / total) * 100 * 10) / 10 : 0,
            color: colors[index % colors.length]
          }));

          console.log(`✅ Tipos de emergencia obtenidos para ${days} días:`, triggerTypes.length, 'tipos');
          resolve(triggerTypes);
        }
      });
    });
  }

  // Obtener estadísticas generales
  getGeneralStats(days = 30) {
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

      this.db.get(sql, [], (err, row) => {
        if (err) {
          console.error('❌ Error obteniendo estadísticas generales:', err.message);
          reject(err);
        } else {
          const triggerTypeNames = {
            'panic_button': 'Botón de Pánico',
            'medical': 'Emergencia Médica',
            'accident': 'Accidente',
            'fire': 'Incendio',
            'theft': 'Robo'
          };

          const stats = {
            totalEmergencies: row?.totalEmergencies || 0,
            avgResponseTime: Math.round(row?.avgResponseTime || 0),
            resolutionRate: Math.round((row?.resolutionRate || 0) * 10) / 10,
            mostCommonTrigger: triggerTypeNames[row?.mostCommonTrigger] || 'N/A'
          };

          console.log(`✅ Estadísticas generales obtenidas para ${days} días:`, stats);
          resolve(stats);
        }
      });
    });
  }

  // Cerrar conexión
  close() {
    if (this.db) {
      this.db.close((err) => {
        if (err) {
          console.error('❌ Error cerrando base de datos:', err.message);
        } else {
          console.log('✅ Base de datos cerrada');
        }
      });
    }
  }
}

module.exports = EmergencyDatabase;
