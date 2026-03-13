const EmergencyDatabase = require('./database');

async function diagnoseAnalyticsData() {
  console.log('🔍 DIAGNÓSTICO DE DATOS DE ANALÍTICAS');
  console.log('=====================================');
  console.log('');

  const db = new EmergencyDatabase();
  
  try {
    console.log('📊 1. VERIFICANDO DATOS BÁSICOS:');
    console.log('');
    
    // Obtener estadísticas básicas
    const stats = await db.getStats();
    console.log('📈 Estadísticas básicas:', stats);
    console.log('');
    
    // Obtener todas las emergencias
    const allEmergencies = await db.getAllEmergencies();
    console.log(`📋 Total emergencias en BD: ${allEmergencies.length}`);
    console.log('');
    
    if (allEmergencies.length > 0) {
      console.log('🔍 Muestra de emergencias (primeras 3):');
      allEmergencies.slice(0, 3).forEach((emergency, index) => {
        console.log(`${index + 1}. ID: ${emergency.id}`);
        console.log(`   Estado: ${emergency.status}`);
        console.log(`   Fecha: ${emergency.timestamp}`);
        console.log(`   Tipo: ${emergency.triggerType}`);
        console.log(`   Ubicación: ${emergency.location ? 'Sí' : 'No'}`);
        console.log('');
      });
    }
    
    console.log('📊 2. PROBANDO MÉTODOS DE ANALÍTICAS:');
    console.log('');
    
    // Probar método de tendencias
    console.log('📈 Probando getEmergencyTrends(30):');
    try {
      const trends = await db.getEmergencyTrends(30);
      console.log(`   Resultados: ${trends.length} registros`);
      if (trends.length > 0) {
        console.log('   Muestra:', trends.slice(0, 2));
      }
    } catch (error) {
      console.log('   ❌ Error:', error.message);
    }
    console.log('');
    
    // Probar método de estadísticas generales
    console.log('📊 Probando getGeneralStats(30):');
    try {
      const generalStats = await db.getGeneralStats(30);
      console.log('   Resultados:', generalStats);
    } catch (error) {
      console.log('   ❌ Error:', error.message);
    }
    console.log('');
    
    // Probar método de ubicaciones
    console.log('📍 Probando getLocationStats(30):');
    try {
      const locations = await db.getLocationStats(30);
      console.log(`   Resultados: ${locations.length} ubicaciones`);
      if (locations.length > 0) {
        console.log('   Muestra:', locations.slice(0, 2));
      }
    } catch (error) {
      console.log('   ❌ Error:', error.message);
    }
    console.log('');
    
    // Probar método de tipos de emergencia
    console.log('🏷️ Probando getTriggerTypeStats(30):');
    try {
      const triggerTypes = await db.getTriggerTypeStats(30);
      console.log(`   Resultados: ${triggerTypes.length} tipos`);
      if (triggerTypes.length > 0) {
        console.log('   Muestra:', triggerTypes.slice(0, 2));
      }
    } catch (error) {
      console.log('   ❌ Error:', error.message);
    }
    console.log('');
    
    // Probar método de tiempos de respuesta
    console.log('⏱️ Probando getResponseTimes(7):');
    try {
      const responseTimes = await db.getResponseTimes(7);
      console.log(`   Resultados: ${responseTimes.length} registros`);
      if (responseTimes.length > 0) {
        console.log('   Muestra:', responseTimes.slice(0, 2));
      }
    } catch (error) {
      console.log('   ❌ Error:', error.message);
    }
    console.log('');
    
    console.log('🔍 3. VERIFICANDO ESTRUCTURA DE DATOS:');
    console.log('');
    
    if (allEmergencies.length > 0) {
      const sample = allEmergencies[0];
      console.log('📋 Estructura de emergencia de ejemplo:');
      console.log('   Campos disponibles:', Object.keys(sample));
      console.log('   activated_at:', sample.activatedAt);
      console.log('   timestamp:', sample.timestamp);
      console.log('   status:', sample.status);
      console.log('   triggerType:', sample.triggerType);
      console.log('   location presente:', !!sample.location);
      console.log('   resolvedAt:', sample.resolvedAt);
    }
    
    console.log('');
    console.log('🎯 DIAGNÓSTICO COMPLETADO');
    
  } catch (error) {
    console.error('❌ Error durante el diagnóstico:', error);
  } finally {
    db.close();
  }
}

// Ejecutar diagnóstico
diagnoseAnalyticsData().catch(console.error);

