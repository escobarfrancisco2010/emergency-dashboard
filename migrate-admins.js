const db = require('./database');
const AdminModel = require('./backend/models/AdminModel');
const logger = require('./backend/services/LoggerService');

async function migrateAdmins() {
  console.log('👥 Iniciando migración de usuarios administradores a Firebase...');
  
  return new Promise((resolve, reject) => {
    db.all("SELECT * FROM admins", async (err, rows) => {
      if (err) {
        console.error('❌ Error al leer usuarios de SQLite:', err);
        return reject(err);
      }

      console.log(`📊 Se encontraron ${rows.length} usuarios en SQLite.`);

      for (const row of rows) {
        try {
          // Verificar si ya existe en Firebase
          const existing = await AdminModel.findByUsername(row.username);
          if (!existing) {
            console.log(`➕ Migrando usuario: ${row.username}...`);
            await AdminModel.create(row.username, row.password, row.role);
          } else {
            console.log(`⏩ El usuario ${row.username} ya existe en Firebase.`);
          }
        } catch (error) {
          console.error(`❌ Error migrando usuario ${row.username}:`, error);
        }
      }

      console.log('✅ Migración de usuarios completada.');
      resolve();
      process.exit(0);
    });
  });
}

// Dar un pequeño delay para que Firebase se inicialice
setTimeout(migrateAdmins, 2000);
