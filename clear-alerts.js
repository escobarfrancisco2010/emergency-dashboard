const EmergencyModel = require('./backend/models/EmergencyModel');
const EmergencyService = require('./backend/services/EmergencyService');

async function clearAllAlerts() {
  console.log('🧹 Iniciando limpieza de todas las alertas...');
  try {
    await EmergencyModel.deleteAll();
    // También limpiar la memoria del servicio si está corriendo
    // En este script estamos cargando una nueva instancia, pero 
    // EmergencyService.js exporta un singleton.
    if (EmergencyService && EmergencyService.activeEmergencies) {
      EmergencyService.activeEmergencies.clear();
    }
    console.log('✅ Base de datos de emergencias e historial de ubicaciones limpiados con éxito.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error al eliminar las alertas:', error);
    process.exit(1);
  }
}

clearAllAlerts();
