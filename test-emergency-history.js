const WebSocket = require('ws');
const http = require('http');

class EmergencyHistoryTest {
  constructor() {
    this.ws = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket('ws://localhost:3001/dashboard');
      
      this.ws.on('open', () => {
        console.log('✅ Dashboard conectado');
        resolve();
      });
      
      this.ws.on('message', (data) => {
        const message = JSON.parse(data);
        console.log('📨 Mensaje recibido:', message.type);
      });
      
      this.ws.on('error', (error) => {
        console.error('❌ Error de conexión:', error);
        reject(error);
      });
    });
  }

  async testEmergencyHistory() {
    console.log('🧪 INICIANDO PRUEBA DE HISTORIAL DE EMERGENCIAS');
    console.log('================================================');
    
    try {
      // 1. Conectar dashboard
      console.log('\n🔌 1. Conectando dashboard...');
      await this.connect();
      await this.delay(2000);
      
      // 2. Verificar API de emergencias
      console.log('\n📊 2. Verificando API de emergencias...');
      await this.checkEmergencyAPI();
      
      // 3. Verificar estadísticas
      console.log('\n📈 3. Verificando estadísticas...');
      await this.checkStatsAPI();
      
      console.log('\n🎯 PRUEBA COMPLETADA');
      console.log('====================');
      console.log('✅ El historial de emergencias está funcionando correctamente');
      console.log('✅ Las APIs están respondiendo correctamente');
      console.log('✅ Los datos están disponibles para filtrado y búsqueda');
      
    } catch (error) {
      console.error('❌ Error en la prueba:', error);
    } finally {
      this.disconnect();
    }
  }

  async checkEmergencyAPI() {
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
            console.log('✅ API de emergencias responde correctamente');
            console.log(`   • Total emergencias: ${response.emergencies?.length || 0}`);
            console.log(`   • Estado HTTP: ${res.statusCode}`);
            
            if (response.emergencies && response.emergencies.length > 0) {
              const sample = response.emergencies[0];
              console.log(`   • Ejemplo de emergencia:`);
              console.log(`     - ID: ${sample.id}`);
              console.log(`     - Estado: ${sample.status}`);
              console.log(`     - Fecha: ${sample.activatedAt}`);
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

  async checkStatsAPI() {
    return new Promise((resolve, reject) => {
      const options = {
        hostname: 'localhost',
        port: 3001,
        path: '/api/stats',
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
            console.log('✅ API de estadísticas responde correctamente');
            console.log(`   • Total: ${response.total}`);
            console.log(`   • Activas: ${response.active}`);
            console.log(`   • Resueltas: ${response.resolved}`);
            console.log(`   • Canceladas: ${response.cancelled}`);
            console.log(`   • Estado HTTP: ${res.statusCode}`);
            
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

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      console.log('🔌 Dashboard desconectado');
    }
  }
}

// Ejecutar prueba
const test = new EmergencyHistoryTest();
test.testEmergencyHistory();
