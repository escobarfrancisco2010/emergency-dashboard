const EmergencyDatabase = require('./database');

async function createDirectEmergency() {
  const db = new EmergencyDatabase();

  try {
    // Inicializar la base de datos
    await db.init();

    // Crear una emergencia de prueba
    const emergency = {
      id: 'emergency_test_001',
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

    // Guardar en la base de datos
    await db.createEmergency(emergency);

    console.log('✅ Emergencia de prueba creada exitosamente:', emergency.id);

    // Verificar que se guardó correctamente
    const savedEmergency = await db.getEmergencyById(emergency.id);
    if (savedEmergency) {
      console.log('✅ Emergencia verificada en BD:', savedEmergency.id, savedEmergency.status);
    } else {
      console.log('❌ Emergencia no encontrada en BD');
    }

  } catch (error) {
    console.error('❌ Error creando emergencia:', error);
  } finally {
    db.close();
  }
}

// Ejecutar
createDirectEmergency().catch(console.error);
