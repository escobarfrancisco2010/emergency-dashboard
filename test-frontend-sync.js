const WebSocket = require('ws');
const http = require('http');

class FrontendTest {
  constructor() {
    this.ws = null;
    this.emergencyId = null;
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
        
        if (message.type === 'dashboard_connected') {
          console.log('📊 Estadísticas al conectar:');
          console.log('   • Total emergencias:', message.total);
          console.log('   • Emergencias activas:', message.active);
          console.log('   • Emergencias resueltas:', message.resolved);
          console.log('   • Emergencias canceladas:', message.cancelled);
          console.log('   • Emergencias activas en lista:', message.activeEmergencies?.length || 0);
        }
      });
      
      this.ws.on('error', (error) => {
        console.error('❌ Error de conexión:', error);
        reject(error);
      });
    });
  }

  async testFrontendSync() {
    console.log('🧪 INICIANDO PRUEBA DE SINCRONIZACIÓN FRONTEND');
    console.log('==============================================');
    
    try {
      // 1. Verificar estado inicial
      console.log('\n📊 1. Estado inicial...');
      await this.checkStats('Estado inicial');
      
      // 2. Conectar dashboard (simular recarga)
      console.log('\n🔄 2. Conectando dashboard (simular recarga)...');
      await this.connect();
      await this.delay(2000);
      
      // 3. Verificar que los contadores se mantienen
      console.log('\n📊 3. Verificando contadores después de recarga...');
      await this.checkStats('Después de recarga');
      
      console.log('\n🎯 PRUEBA COMPLETADA');
      console.log('====================');
      console.log('✅ Los contadores deben mantenerse igual');
      console.log('✅ No deben resetearse al recargar');
      console.log('✅ Las estadísticas del servidor deben ser correctas');
      
    } catch (error) {
      console.error('❌ Error en la prueba:', error);
    } finally {
      this.disconnect();
    }
  }

  async checkStats(label) {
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
            
            console.log(`📊 ${label}:`);
            console.log('   • Total emergencias:', response.total);
            console.log('   • Emergencias activas:', response.active);
            console.log('   • Emergencias resueltas:', response.resolved);
            console.log('   • Emergencias canceladas:', response.cancelled);
            console.log('   • Emergencias en lista:', response.emergencies?.length || 0);
            
            resolve();
          } catch (error) {
            console.error('❌ Error parseando respuesta:', error);
            reject(error);
          }
        });
      });

      req.on('error', (error) => {
        console.error('❌ Error verificando estado:', error);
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
const test = new FrontendTest();
test.testFrontendSync();
