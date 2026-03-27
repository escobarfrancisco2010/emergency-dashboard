const FirebaseModel = require('../models/FirebaseModel');
const { db } = require('../config/firebase-config');
const catchAsync = require('../utils/catchAsync');
const logger = require('../services/LoggerService');
const config = require('../config/app-config');

// Función de ayuda para manejar fechas de Firestore
const getDate = (val) => {
  if (!val) return null;
  return val.toDate ? val.toDate() : new Date(val);
};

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

    try {
      const emergencies = [];

      // Obtener emergencias desde Firestore filtradas por fecha usando objeto Date
      const snapshot = await db.collection(config.collections.emergencies)
        .where('activatedAt', '>=', cutoffDate)
        .get();

      snapshot.forEach(doc => {
        emergencies.push({ id: doc.id, ...doc.data() });
      });

      // 1. Estadísticas Generales
      const totalEmergencies = emergencies.length;
      const resolved = emergencies.filter(e => e.status === 'resolved');
      const resolutionRate = totalEmergencies > 0 ? (resolved.length / totalEmergencies) * 100 : 0;
      
      // Calcular tiempo promedio de respuesta (de activatedAt a resolvedAt)
      let totalResponseTime = 0;
      let resolvedWithTime = 0;
      
      resolved.forEach(e => {
        const actDate = getDate(e.activatedAt);
        const resDate = getDate(e.resolvedAt);
        if (actDate && resDate) {
          const start = actDate.getTime();
          const end = resDate.getTime();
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
        const actDate = getDate(e.activatedAt);
        if (!actDate) return;
        
        const dateKey = actDate.toISOString().split('T')[0];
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
        .map(t => {
          // Ajuste de zona horaria para evitar desfase de día
          const dateParts = t.date.split('-');
          return {
            ...t,
            date: dateParts[2] + '/' + dateParts[1]
          };
        });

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
      emergencies.filter(e => e.status === 'resolved').forEach(e => {
        const actDate = getDate(e.activatedAt);
        const resDate = getDate(e.resolvedAt);
        
        if (actDate && resDate) {
          const dateKey = actDate.toISOString().split('T')[0];
          if (!responseTimesMap[dateKey]) {
            responseTimesMap[dateKey] = { sum: 0, count: 0, date: dateKey };
          }
          const start = actDate.getTime();
          const end = resDate.getTime();
          responseTimesMap[dateKey].sum += (end - start) / (1000 * 60);
          responseTimesMap[dateKey].count++;
        }
      });

      const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
      const responseTimeData = Object.values(responseTimesMap)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map(r => {
          const dateParts = r.date.split('-');
          const d = new Date(dateParts[0], parseInt(dateParts[1])-1, dateParts[2]);
          return {
            day: dayNames[d.getDay()],
            avgResponseTime: Math.round(r.sum / r.count * 10) / 10,
            emergencies: r.count,
            date: r.date
          };
        }).slice(-7);

      res.status(200).json({
        success: true,
        data: {
          totalStats: {
            totalEmergencies,
            avgResponseTime: Math.round(avgResponseTime * 10) / 10,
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
