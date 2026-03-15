// Usando fetch nativo de Node 18+

async function testUserAPI() {
  console.log('🧪 Probando API de Gestión de Usuarios...');
  
  try {
    // 1. Login para obtener token
    const loginRes = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    
    const loginData = await loginRes.json();
    if (!loginData.success) {
      console.error('❌ Error en login:', loginData);
      process.exit(1);
    }
    
    const token = loginData.token;
    console.log('🔑 Login exitoso, token obtenido.');

    // 2. Obtener usuarios
    const usersRes = await fetch('http://localhost:3001/api/users/', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    
    console.log(`📡 Status: ${usersRes.status}`);
    const bodyText = await usersRes.text();
    console.log('📄 Raw Body Length:', bodyText.length);
    
    try {
        const usersData = JSON.parse(bodyText);
        console.log(`👥 Usuarios encontrados: ${usersData.results}`);
        if (usersData.data) {
            console.log('📊 Lista:', usersData.data.map(u => `@${u.username} (${u.role})`));
        }
        console.log('✅ API de usuarios verificada correctamente.');
    } catch (e) {
        console.error('❌ Error parseando JSON:', e.message);
        console.error('📝 Contenido recibido:', bodyText.substring(0, 500));
        process.exit(1);
    }

    process.exit(0);
  } catch (error) {
    console.error('❌ Error crítico en la prueba:', error);
    process.exit(1);
  }
}

testUserAPI();
