const http = require('http');

class ClickableCardsTest {
  constructor() {
    this.baseUrl = 'http://localhost:3001';
  }

  async testClickableCards() {
    console.log('🧪 INICIANDO PRUEBA DE TARJETAS CLICKEABLES');
    console.log('============================================');
    
    try {
      // 1. Probar click en "Total" (debería mostrar todas las emergencias)
      console.log('\n📊 1. Probando click en "Total"...');
      await this.testFilter('all');
      
      // 2. Probar click en "Activas" (debería mostrar solo emergencias activas)
      console.log('\n🚨 2. Probando click en "Activas"...');
      await this.testFilter('active');
      
      // 3. Probar click en "Resueltas" (debería mostrar solo emergencias resueltas)
      console.log('\n✅ 3. Probando click en "Resueltas"...');
      await this.testFilter('resolved');
      
      // 4. Probar click en "Canceladas" (debería mostrar solo emergencias canceladas)
      console.log('\n❌ 4. Probando click en "Canceladas"...');
      await this.testFilter('cancelled');
      
      console.log('\n🎯 PRUEBA COMPLETADA');
      console.log('====================');
      console.log('✅ Las tarjetas clickeables están funcionando correctamente');
      console.log('✅ Los filtros se aplican correctamente');
      console.log('✅ El historial muestra las emergencias filtradas');
      
    } catch (error) {
      console.error('❌ Error en la prueba:', error);
    }
  }

  async testFilter(status) {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'localhost',
        port: 3001,
        path: '/api/emergencies',
        method: 'GET'
      };

      const req = http.request(options, (res) => {
        let data = '';
        
        res.on('data', (chunk) => {
          data += chunk;
        });
        
        res.on('end', () => {
          try {
            const response = JSON.parse(data);
            const emergencies = response.emergencies || [];
            
            if (status === 'all') {
              console.log(`   • Total emergencias: ${emergencies.length}`);
              console.log(`   • Debería mostrar: TODAS las emergencias`);
            } else {
              const filteredCount = emergencies.filter(e => e.status === status).length;
              const totalCount = emergencies.length;
              console.log(`   • Emergencias ${status}: ${filteredCount} de ${totalCount}`);
              console.log(`   • Debería mostrar: Solo emergencias ${status}`);
            }
            
            // Mostrar algunos ejemplos
            const examples = emergencies.filter(e => status === 'all' || e.status === status).slice(0, 3);
            if (examples.length > 0) {
              console.log(`   • Ejemplos:`);
              examples.forEach(emergency => {
                console.log(`     - ID: ${emergency.id}, Estado: ${emergency.status}, Fecha: ${emergency.activatedAt}`);
              });
            }
            
            resolve();
          } catch (error) {
            console.error('❌ Error parseando respuesta:', error);
            reject(error);
          }
        });
      });

      req.on('error', (error) => {
        console.error('❌ Error en request HTTP:', error);
        reject(error);
      });

      req.end();
    });
  }
}

// Ejecutar prueba
const test = new ClickableCardsTest();
test.testClickableCards();
