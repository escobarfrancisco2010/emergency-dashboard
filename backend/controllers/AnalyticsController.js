const FirebaseModel = require('../models/FirebaseModel');
const { db } = require('../config/firebase-config');
const catchAsync = require('../utils/catchAsync');
const logger = require('../services/LoggerService');

class AnalyticsController {
  /**
   * Obtiene datos consolidados para el dashboard de analíticas
   */
  static getDashboardData = catchAsync(async (req, res, next) => {
    const { range = '30d' } = req.query;
    
    // Calcular fecha de corte según el rango
    let days = 30;
    if (range === '7d') days = 7;
    else if (range === '90d') days = 90;
    else if (range === '6m') days = 180;
    else if (range === '1y') days = 365;

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoffString = cutoffDate.toISOString();

    try {
      const SettingsModel = require('../models/SettingsModel');
      const bypassFirebase = await SettingsModel.get('bypass_firebase');
      
      const emergencies = [];

      if (bypassFirebase) {
        const sqliteDb = require('../../database');
        const EmergencyModel = require('../models/EmergencyModel');
        const rows = await new Promise((resolve, reject) => {
          sqliteDb.all(
            "SELECT * FROM emergencies WHERE activated_at >= ? ORDER BY activated_at DESC", 
            [cutoffString], 
            (err, rows) => err ? reject(err) : resolve(rows)
          );
        });
        rows.forEach(row => emergencies.push(EmergencyModel.parse(row)));
      } else {
        // Obtener emergencias desde Firestore filtradas por fecha
        const snapshot = await db.collection('emergencies')
          .where('activatedAt', '>=', cutoffString)
          .get();

        snapshot.forEach(doc => {
          emergencies.push({ id: doc.id, ...doc.data() });
        });
      }

      // 1. Estadísticas Generales
      const totalEmergencies = emergencies.length;
      const resolved = emergencies.filter(e => e.status === 'resolved');
      const resolutionRate = totalEmergencies > 0 ? (resolved.length / totalEmergencies) * 100 : 0;
      
      // Calcular tiempo promedio de respuesta (de activatedAt a resolvedAt)
      let totalResponseTime = 0;
      let resolvedWithTime = 0;
      
      resolved.forEach(e => {
        if (e.activatedAt && e.resolvedAt) {
          const start = new Date(e.activatedAt).getTime();
          const end = new Date(e.resolvedAt).getTime();
          const diffMinutes = (end - start) / (1000 * 60);
          if (diffMinutes > 0) {
            totalResponseTime += diffMinutes;
            resolvedWithTime++;
          }
        }
      });
      
      const avgResponseTime = resolvedWithTime > 0 ? totalResponseTime / resolvedWithTime : 0;

      // Encontrar trigger más común
      const triggerCounts = {};
      emergencies.forEach(e => {
        const type = e.triggerType || 'Otros';
        triggerCounts[type] = (triggerCounts[type] || 0) + 1;
      });
      
      let mostCommonTrigger = 'N/A';
      let maxCount = 0;
      for (const [type, count] of Object.entries(triggerCounts)) {
        if (count > maxCount) {
          maxCount = count;
          mostCommonTrigger = type;
        }
      }

      // Mapear nombres de triggers
      const triggerNames = {
        'panic_button': 'Botón de Pánico',
        'medical': 'Emergencia Médica',
        'accident': 'Accidente',
        'fire': 'Incendio',
        'theft': 'Robo'
      };
      mostCommonTrigger = triggerNames[mostCommonTrigger] || mostCommonTrigger;

      // 2. Tendencias (Agrupado por día)
      const trendsMap = {};
      emergencies.forEach(e => {
        const dateKey = new Date(e.activatedAt).toISOString().split('T')[0];
        if (!trendsMap[dateKey]) {
          trendsMap[dateKey] = { date: dateKey, total: 0, active: 0, resolved: 0, cancelled: 0, attending: 0 };
        }
        trendsMap[dateKey].total++;
        if (e.status === 'active') trendsMap[dateKey].active++;
        else if (e.status === 'resolved') trendsMap[dateKey].resolved++;
        else if (e.status === 'cancelled') trendsMap[dateKey].cancelled++;
        else if (e.status === 'attending') trendsMap[dateKey].attending++;
      });

      const timeRangeData = Object.values(trendsMap)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(t => ({
          ...t,
          date: new Date(t.date).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })
        }));

      // 3. Tipos de Emergencia (Pie Chart)
      const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#6b7280'];
      const triggerTypeData = Object.entries(triggerCounts).map(([type, count], index) => ({
        type: triggerNames[type] || type,
        count,
        percentage: totalEmergencies > 0 ? Math.round((count / totalEmergencies) * 100 * 10) / 10 : 0,
        color: colors[index % colors.length]
      })).sort((a, b) => b.count - a.count);

      // 4. Ubicaciones (Heatmap/Table)
      const locationCounts = {};
      emergencies.forEach(e => {
        const addr = e.location?.address || {};
        const locName = addr.neighborhood || addr.city || addr.state || 'Ubicación desconocida';
        locationCounts[locName] = (locationCounts[locName] || 0) + 1;
      });

      const locationData = Object.entries(locationCounts).map(([location, count]) => ({
        location,
        count,
        percentage: totalEmergencies > 0 ? Math.round((count / totalEmergencies) * 100 * 10) / 10 : 0
      })).sort((a, b) => b.count - a.count).slice(0, 10);

      // 5. Tiempos de Respuesta
      const responseTimesMap = {};
      emergencies.filter(e => e.status === 'resolved' && e.activatedAt && e.resolvedAt).forEach(e => {
        const dateKey = new Date(e.activatedAt).toISOString().split('T')[0];
        if (!responseTimesMap[dateKey]) {
          responseTimesMap[dateKey] = { sum: 0, count: 0, date: dateKey };
        }
        const start = new Date(e.activatedAt).getTime();
        const end = new Date(e.resolvedAt).getTime();
        responseTimesMap[dateKey].sum += (end - start) / (1000 * 60);
        responseTimesMap[dateKey].count++;
      });

      const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
      const responseTimeData = Object.values(responseTimesMap)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(r => ({
          day: dayNames[new Date(r.date).getUTCDay()],
          avgResponseTime: Math.round(r.sum / r.count),
          emergencies: r.count,
          date: r.date
        })).slice(-7);

      res.status(200).json({
        success: true,
        data: {
          totalStats: {
            totalEmergencies,
            avgResponseTime: Math.round(avgResponseTime),
            resolutionRate: Math.round(resolutionRate * 10) / 10,
            mostCommonTrigger
          },
          timeRangeData,
          triggerTypeData,
          locationData,
          responseTimeData
        }
      });

    } catch (error) {
      logger.error('❌ Error calculando analíticas desde Firestore:', error);
      res.status(500).json({
        success: false,
        error: 'Error al procesar los datos de analíticas'
      });
    }
  });
}

module.exports = AnalyticsController;
