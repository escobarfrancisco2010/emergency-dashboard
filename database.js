const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'emergencies.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('❌ Error conectando a la base de datos:', err.message);
  } else {
    console.log('✅ Base de datos SQLite conectada:', dbPath);
    createTables();
  }
});

function createTables() {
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

  const createAdminsTable = `
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT DEFAULT 'admin',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createSettingsTable = `
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;

  const createAuditLogsTable = `
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      userId TEXT,
      username TEXT,
      action TEXT NOT NULL,
      resource TEXT NOT NULL,
      details TEXT,
      success INTEGER DEFAULT 1,
      ipAddress TEXT,
      timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
      serverTimestamp TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `;

  db.serialize(() => {
    db.run(createEmergenciesTable, (err) => {
      if (err) console.error('❌ Error creando tabla emergencias:', err.message);
      else {
        console.log('✅ Tabla emergencias verificada');
        addMissingColumns();
      }
    });

    db.run(createLocationHistoryTable, (err) => {
      if (err) console.error('❌ Error creando tabla historial de ubicación:', err.message);
      else console.log('✅ Tabla historial de ubicación verificada');
    });

    db.run(createNotificationsTable, (err) => {
      if (err) console.error('❌ Error creando tabla notificaciones:', err.message);
      else console.log('✅ Tabla notificaciones verificada');
    });

    db.run(createAdminsTable, (err) => {
      if (err) console.error('❌ Error creando tabla admins:', err.message);
      else {
        console.log('✅ Tabla admins verificada');
        ensureDefaultAdmin();
      }
    });

    db.run(createSettingsTable, (err) => {
      if (err) console.error('❌ Error creando tabla settings:', err.message);
      else {
        console.log('✅ Tabla settings verificada');
        ensureDefaultSettings();
      }
    });

    db.run(createAuditLogsTable, (err) => {
      if (err) console.error('❌ Error creando tabla audit_logs:', err.message);
      else console.log('✅ Tabla audit_logs verificada');
    });
  });
}

function ensureDefaultSettings() {
  db.get("SELECT * FROM settings WHERE key = 'bypass_firebase'", [], (err, row) => {
    if (err) return;
    if (!row) {
      db.run("INSERT INTO settings (key, value) VALUES ('bypass_firebase', '1')", (err) => {
        if (err) console.error('❌ Error creando configuración por defecto:', err.message);
        else console.log('⚙️ Configuración bypass_firebase inicializada en true');
      });
    }
  });
}

function ensureDefaultAdmin() {
  const bcrypt = require('bcryptjs');
  const defaultUser = 'admin';
  const defaultPass = 'admin123';

  db.get("SELECT * FROM admins WHERE username = ?", [defaultUser], (err, row) => {
    if (err) return;
    if (!row) {
      const hash = bcrypt.hashSync(defaultPass, 10);
      db.run("INSERT INTO admins (username, password) VALUES (?, ?)", [defaultUser, hash], (err) => {
        if (err) console.error('❌ Error creando admin por defecto:', err.message);
        else console.log('👥 Usuario admin por defecto creado');
      });
    }
  });
}

function addMissingColumns() {
  const emergencyColumns = [
    { name: 'attended_at', type: 'TEXT' },
    { name: 'attendance_notes', type: 'TEXT' },
    { name: 'attending_operator', type: 'TEXT' },
    { name: 'medical_profile', type: 'TEXT' },
    { name: 'comments', type: 'TEXT' }
  ];

  db.all("PRAGMA table_info(emergencies)", (err, rows) => {
    if (err) return;
    const existing = rows.map(row => row.name);
    emergencyColumns.forEach(col => {
      if (!existing.includes(col.name)) {
        db.run(`ALTER TABLE emergencies ADD COLUMN ${col.name} ${col.type}`);
      }
    });
  });

  db.all("PRAGMA table_info(notifications)", (err, rows) => {
    if (err) return;
    const existing = rows.map(row => row.name);
    if (!existing.includes('emergency_id')) {
      db.run(`ALTER TABLE notifications ADD COLUMN emergency_id TEXT`);
    }
    if (!existing.includes('is_read')) {
      db.run(`ALTER TABLE notifications ADD COLUMN is_read INTEGER DEFAULT 0`);
    }
  });
}

module.exports = db;
