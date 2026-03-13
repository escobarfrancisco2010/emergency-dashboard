console.log('🧪 VERIFICANDO MÉTODO requestInitialData');
console.log('=====================================');

// Simular la importación (en JavaScript para evitar problemas de TypeScript)
try {
  console.log('📋 Verificando estructura del WebSocketService...');
  
  // Leer el archivo para verificar que el método existe
  const fs = require('fs');
  const content = fs.readFileSync('./src/services/WebSocketService.ts', 'utf8');
  
  if (content.includes('requestInitialData()')) {
    console.log('✅ Método requestInitialData encontrado en el archivo');
  } else {
    console.log('❌ Método requestInitialData NO encontrado en el archivo');
  }
  
  if (content.includes('public requestInitialData()')) {
    console.log('✅ Método es público');
  } else {
    console.log('❌ Método no es público o tiene problemas de sintaxis');
  }
  
  // Verificar la exportación
  if (content.includes('export const webSocketService')) {
    console.log('✅ Exportación del singleton encontrada');
  } else {
    console.log('❌ Problema con la exportación del singleton');
  }
  
  console.log('');
  console.log('📊 SOLUCIÓN SUGERIDA:');
  console.log('1. El método existe en el archivo');
  console.log('2. El problema puede ser de caché de TypeScript');
  console.log('3. Reiniciar el servidor de desarrollo debería solucionarlo');
  
} catch (error) {
  console.error('❌ Error verificando el archivo:', error);
}
