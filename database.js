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
        latitude REAL,
        longitude REAL,
        accuracy REAL,
        address TEXT,
        user_profile TEXT,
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

    this.db.run(createEmergenciesTable, (err) => {
      if (err) {
        console.error('❌ Error creando tabla emergencias:', err.message);
      } else {
        console.log('✅ Tabla emergencias creada/verificada');
      }
    });

    this.db.run(createLocationHistoryTable, (err) => {
      if (err) {
        console.error('❌ Error creando tabla historial de ubicación:', err.message);
      } else {
        console.log('✅ Tabla historial de ubicación creada/verificada');
      }
    });
  }

  // Crear nueva emergencia
  createEmergency(emergency) {
    return new Promise((resolve, reject) => {
      const sql = `
        INSERT INTO emergencies (
          id, trigger_type, status, activated_at, latitude, longitude, 
          accuracy, address, user_profile, contacts
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
        JSON.stringify(emergency.contacts)
      ];

      this.db.run(sql, params, function(err) {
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
          latitude = ?,
          longitude = ?,
          accuracy = ?,
          address = ?,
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
        emergency.location?.latitude,
        emergency.location?.longitude,
        emergency.location?.accuracy,
        JSON.stringify(emergency.location?.address),
        emergency.id
      ];

      this.db.run(sql, params, function(err) {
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

      this.db.run(sql, params, function(err) {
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

  // Obtener estadísticas
  getStats() {
    return new Promise((resolve, reject) => {
      const sql = `
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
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
      location: {
        latitude: row.latitude,
        longitude: row.longitude,
        accuracy: row.accuracy,
        address: row.address ? JSON.parse(row.address) : null
      },
      userProfile: row.user_profile ? JSON.parse(row.user_profile) : null,
      contacts: row.contacts ? JSON.parse(row.contacts) : null
    };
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
