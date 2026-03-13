// Solución temporal para el problema de carga de datos
// Agregar esto al inicio del componente EmergencyHistory

const loadAllEmergencies = async () => {
  setIsLoading(true);
  try {
    console.log('🔄 Cargando emergencias desde API...');
    
    // Intentar con URL absoluta primero
    let response = await fetch('http://localhost:3001/api/emergencies');
    
    if (!response.ok) {
      // Fallback a URL relativa
      response = await fetch('/api/emergencies');
    }
    
    console.log('📡 Respuesta de API:', response.status, response.statusText);
    
    if (response.ok) {
      const data = await response.json();
      console.log('📊 Datos recibidos:', data);
      console.log('📋 Emergencias cargadas:', data.emergencies?.length || 0);
      setAllEmergencies(data.emergencies || []);
    } else {
      console.error('❌ Error en respuesta de API:', response.status, response.statusText);
    }
  } catch (error) {
    console.error('❌ Error cargando emergencias:', error);
  } finally {
    setIsLoading(false);
  }
};

