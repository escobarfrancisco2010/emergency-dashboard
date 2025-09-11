const sqlite3 = require('sqlite3').verbose();
const path = require('path');

console.log('🔍 VERIFICANDO FECHAS EN LA BASE DE DATOS');
console.log('========================================');
console.log('');

const dbPath = path.join(__dirname, 'emergencies.db');
const db = new sqlite3.Database(dbPath);

// Verificar si el archivo de BD existe
const fs = require('fs');
if (!fs.existsSync(dbPath)) {
  console.log('❌ Archivo de base de datos no encontrado:', dbPath);
  process.exit(1);
}

console.log('✅ Base de datos encontrada:', dbPath);
console.log('');

// Consulta básica para ver todas las emergencias
db.all("SELECT id, status, activated_at, trigger_type FROM emergencies ORDER BY activated_at DESC", [], (err, rows) => {
  if (err) {
    console.error('❌ Error consultando emergencias:', err.message);
  } else {
    console.log(`📊 Total emergencias en BD: ${rows.length}`);
    console.log('');
    
    if (rows.length > 0) {
      console.log('📋 Lista de emergencias:');
      rows.forEach((row, index) => {
        console.log(`${index + 1}. ID: ${row.id}`);
        console.log(`   Estado: ${row.status}`);
        console.log(`   Fecha: ${row.activated_at}`);
        console.log(`   Tipo: ${row.trigger_type}`);
        
        // Verificar si la fecha está en el rango de los últimos 30 días
        const emergencyDate = new Date(row.activated_at);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const isInRange = emergencyDate >= thirtyDaysAgo;
        console.log(`   En rango 30d: ${isInRange ? '✅' : '❌'} (${emergencyDate.toLocaleDateString()})`);
        console.log('');
      });
      
      // Probar la consulta de tendencias manualmente
      console.log('🔍 PROBANDO CONSULTA DE TENDENCIAS:');
      console.log('');
      
      const trendsQuery = `
        SELECT 
          DATE(activated_at) as date,
          COUNT(*) as total,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
          SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved,
          SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled,
          SUM(CASE WHEN status = 'attending' THEN 1 ELSE 0 END) as attending
        FROM emergencies 
        WHERE activated_at >= datetime('now', '-30 days')
        GROUP BY DATE(activated_at)
        ORDER BY date DESC
        LIMIT 30
      `;
      
      db.all(trendsQuery, [], (err, trendRows) => {
        if (err) {
          console.error('❌ Error en consulta de tendencias:', err.message);
        } else {
          console.log(`📈 Resultados de tendencias: ${trendRows.length} registros`);
          trendRows.forEach(row => {
            console.log(`   ${row.date}: ${row.total} total, ${row.active} activas, ${row.resolved} resueltas`);
          });
        }
        
        // Probar consulta de estadísticas generales
        console.log('');
        console.log('📊 PROBANDO ESTADÍSTICAS GENERALES:');
        
        const statsQuery = `
          SELECT 
            COUNT(*) as totalEmergencies,
            AVG(
              CASE 
                WHEN resolved_at IS NOT NULL THEN 
                  (julianday(resolved_at) - julianday(activated_at)) * 24 * 60
                ELSE NULL 
              END
            ) as avgResponseTime
          FROM emergencies 
          WHERE activated_at >= datetime('now', '-30 days')
        `;
        
        db.get(statsQuery, [], (err, statsRow) => {
          if (err) {
            console.error('❌ Error en consulta de estadísticas:', err.message);
          } else {
            console.log('📊 Estadísticas calculadas:');
            console.log(`   Total emergencias (30d): ${statsRow.totalEmergencies}`);
            console.log(`   Tiempo promedio respuesta: ${statsRow.avgResponseTime ? Math.round(statsRow.avgResponseTime) : 'N/A'} minutos`);
          }
          
          db.close();
        });
      });
      
    } else {
      console.log('⚠️ No hay emergencias en la base de datos');
      db.close();
    }
  }
});

