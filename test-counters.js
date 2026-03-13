const WebSocket = require('ws');
const http = require('http');

class CounterTest {
  constructor() {
    this.ws = null;
    this.emergencyId = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket('ws://localhost:3001/mobile');
      
      this.ws.on('open', () => {
        console.log('✅ Conectado al servidor');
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

  async testCounters() {
    console.log('🧪 INICIANDO PRUEBA DE CONTADORES');
    console.log('==================================');
    
    try {
      // 1. Conectar al servidor
      await this.connect();
      
      // 2. Verificar estado inicial
      console.log('\n📊 1. Estado inicial...');
      await this.checkStats('Estado inicial');
      
      // 3. Activar emergencia
      console.log('\n📱 2. Activando emergencia...');
      await this.activateEmergency();
      await this.delay(2000);
      await this.checkStats('Después de activar');
      
      // 4. Resolver emergencia
      console.log('\n✅ 3. Resolviendo emergencia...');
      await this.resolveEmergency();
      await this.delay(2000);
      await this.checkStats('Después de resolver');
      
      // 5. Activar otra emergencia
      console.log('\n📱 4. Activando segunda emergencia...');
      await this.activateEmergency();
      await this.delay(2000);
      await this.checkStats('Después de segunda activación');
      
      console.log('\n🎯 PRUEBA COMPLETADA');
      console.log('====================');
      console.log('✅ Contadores deben mostrar:');
      console.log('   • Total: 2 (ambas emergencias)');
      console.log('   • Activas: 1 (solo la segunda)');
      console.log('   • Resueltas: 1 (la primera)');
      console.log('   • Canceladas: 0');
      
    } catch (error) {
      console.error('❌ Error en la prueba:', error);
    } finally {
      this.disconnect();
    }
  }

  activateEmergency() {
    return new Promise((resolve) => {
      this.emergencyId = `test_emergency_${Date.now()}`;
      
      const message = {
        type: 'emergency_activated',
        emergencyId: this.emergencyId,
        triggerType: 'manual',
        userProfile: {
          name: 'Usuario Test',
          phone: '+595991234567'
        },
        location: {
          latitude: -25.2637,
          longitude: -57.5759,
          accuracy: 10
        }
      };
      
      this.ws.send(JSON.stringify(message));
      console.log('📤 Emergencia activada:', this.emergencyId);
      
      setTimeout(resolve, 1000);
    });
  }

  resolveEmergency() {
    return new Promise((resolve) => {
      const message = {
        type: 'emergency_resolved',
        emergencyId: this.emergencyId,
        notes: 'Emergencia resuelta exitosamente'
      };
      
      this.ws.send(JSON.stringify(message));
      console.log('📤 Emergencia resuelta:', this.emergencyId);
      
      setTimeout(resolve, 1000);
    });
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
      console.log('🔌 Desconectado del servidor');
    }
  }
}

// Ejecutar prueba
const test = new CounterTest();
test.testCounters();
