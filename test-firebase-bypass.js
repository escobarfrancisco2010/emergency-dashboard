const axios = require('axios');
const path = require('path');
const fs = require('fs');

async function runTests() {
  console.log('🔄 Iniciando pruebas estructuradas de Bypass de Firebase...\n');
  const token = await getAdminToken();
  if (!token) return;

  const api = axios.create({
    baseURL: 'http://localhost:5000/api',
    headers: { Authorization: `Bearer ${token}` }
  });

  try {
    // 1. Activar bypass
    console.log('1️⃣ Activando bypass de Firebase...');
    const setRes = await api.put('/settings/bypass_firebase', { value: true });
    console.log(`   ✅ Bypass activado: ${setRes.data.data.bypass_firebase}\n`);

    // 2. Probar Analíticas
    console.log('2️⃣ Probando Endpoint de Analíticas (Dashboard) desde SQLite...');
    const anaRes = await api.get('/analytics/dashboard');
    console.log(`   ✅ Respuesta de Analíticas recibida. Total Emergencias: ${anaRes.data.data?.totalStats?.totalEmergencies}\n`);

    // 3. Crear Log de Auditoría
    console.log('3️⃣ Probando Creación de Log de Auditoría en SQLite...');
    const auditBody = {
      action: 'test_bypass_action',
      resource: 'test_resource',
      details: 'Test de creación de log de auditoría con bypass activo'
    };
    const auditRes = await api.post('/audit', auditBody);
    console.log(`   ✅ Log creado con ID: ${auditRes.data.data?.id}\n`);

    // 4. Leer Logs de Auditoría
    console.log('4️⃣ Probando Lectura de Logs de Auditoría desde SQLite...');
    const getAuditRes = await api.get('/audit?limit=5');
    console.log(`   ✅ Se recuperaron ${getAuditRes.data.data?.logs?.length} logs. El más reciente pertenece a la acción: ${getAuditRes.data.data?.logs[0]?.action}\n`);

    // 5. Desactivar bypass
    console.log('5️⃣ Desactivando bypass (volviendo a Firebase)...');
    const setOffRes = await api.put('/settings/bypass_firebase', { value: false });
    console.log(`   ✅ Bypass desactivado: ${setOffRes.data.data.bypass_firebase}\n`);
    
    // 6. Probar Analíticas en Firebase
    console.log('6️⃣ Probando Endpoint de Analíticas en Firebase...');
    const fbAnaRes = await api.get('/analytics/dashboard');
    console.log(`   ✅ Respuesta de Analíticas Firebase. Total Emergencias: ${fbAnaRes.data.data?.totalStats?.totalEmergencies}\n`);

    console.log('🎉 Todas las pruebas de backend finalizaron con éxito.');
  } catch (err) {
    console.error('❌ Falló alguna prueba:', err.response?.data || err.message);
  }
}

async function getAdminToken() {
  try {
    const res = await axios.post('http://localhost:5000/api/auth/login', {
      username: 'admin',
      password: 'adminpassword' // Ajustar según tu entorno de pruebas o mock
    });
    return res.data.token;
  } catch (err) {
    if (err.response?.status === 401) {
       console.log('Fallo de credenciales, intentando default admin123...');
       const res2 = await axios.post('http://localhost:5000/api/auth/login', {
          username: 'admin',
          password: 'admin123' 
       });
       return res2.data.token;
    }
    console.error('Error obteniendo token maestro:', err.message);
    return null;
  }
}

runTests();
