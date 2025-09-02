// Script para probar la API desde el navegador
// Ejecutar en la consola del navegador

async function testAPI() {
  console.log('🧪 Probando API desde frontend...');
  
  try {
    const response = await fetch('/api/emergencies');
    console.log('📡 Status:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('📊 Datos completos:', data);
      console.log('📋 Total emergencias:', data.emergencies?.length || 0);
      
      if (data.emergencies && data.emergencies.length > 0) {
        console.log('🔍 Primera emergencia:', data.emergencies[0]);
      }
    } else {
      console.error('❌ Error en respuesta:', response.status, response.statusText);
    }
  } catch (error) {
    console.error('❌ Error en fetch:', error);
  }
}

// Ejecutar la prueba
testAPI();
