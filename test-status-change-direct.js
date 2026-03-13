// Script para probar el cambio de estado directamente en el servidor
const EmergencyDatabase = require('./database');

// Simular la lógica del servidor para probar el cambio de estado
async function testStatusChangeDirect() {
  const db = new EmergencyDatabase();

  try {
    // Inicializar la base de datos
    await db.init();

    console.log('🔍 Buscando emergencia de prueba...');

    // Crear una nueva emergencia de prueba
    const emergencyId = 'emergency_test_' + Date.now();
    const newEmergency = {
      id: emergencyId,
      triggerType: 'manual',
      status: 'active',
      activatedAt: new Date().toISOString(),
      location: {
        latitude: -25.2637,
        longitude: -57.5759,
        accuracy: 10,
        address: 'Centro, Asunción, Paraguay'
      },
      userProfile: {
        name: 'Usuario de Prueba',
        medicalInfo: 'Sin condiciones médicas conocidas',
        bloodType: 'O+',
        allergies: 'Ninguna',
        medications: 'Ninguna'
      },
      contacts: [
        {
          id: 'contact_001',
          name: 'Contacto de Emergencia',
          phoneNumber: '+595971234567',
          isEmergencyContact: true
        }
      ]
    };

    // Guardar la nueva emergencia
    await db.createEmergency(newEmergency);
    console.log('✅ Nueva emergencia creada:', emergencyId);

    // Buscar la emergencia de prueba
    const emergency = await db.getEmergencyById(emergencyId);

    if (!emergency) {
      console.log('❌ Emergencia de prueba no encontrada');
      return;
    }

    console.log('✅ Emergencia encontrada:', {
      id: emergency.id,
      status: emergency.status,
      triggerType: emergency.triggerType
    });

    // Simular cambio de estado a 'attending'
    console.log('🔄 Cambiando estado a "attending"...');

    emergency.status = 'attending';
    emergency.attendedAt = new Date().toISOString();
    emergency.attendanceNotes = 'Prueba de cambio de estado';
    emergency.attendingOperator = 'Test Operator';

    // Actualizar en base de datos
    await db.updateEmergency(emergency);

    console.log('✅ Emergencia actualizada en BD');

    // Verificar que se guardó correctamente
    const updatedEmergency = await db.getEmergencyById(emergencyId);

    if (updatedEmergency) {
      console.log('✅ Verificación exitosa:', {
        id: updatedEmergency.id,
        status: updatedEmergency.status,
        attendedAt: updatedEmergency.attendedAt,
        attendanceNotes: updatedEmergency.attendanceNotes
      });

      // Verificar estadísticas
      const stats = await db.getStats();
      console.log('📊 Estadísticas actualizadas:', stats);
    } else {
      console.log('❌ Error: Emergencia no encontrada después de la actualización');
    }

  } catch (error) {
    console.error('❌ Error en la prueba:', error);
  } finally {
    db.close();
  }
}

// Ejecutar la prueba
testStatusChangeDirect().catch(console.error);
