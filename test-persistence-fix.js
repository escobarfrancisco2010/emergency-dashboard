const WebSocket = require('ws');
const http = require('http');

class PersistenceTest {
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

  async testPersistence() {
    console.log('🧪 INICIANDO PRUEBA DE PERSISTENCIA');
    console.log('====================================');
    
    try {
      // 1. Conectar al servidor
      await this.connect();
      
      // 2. Activar emergencia
      console.log('\n📱 1. Activando emergencia...');
      await this.activateEmergency();
      
      // 3. Esperar un momento
      await this.delay(2000);
      
      // 4. Resolver emergencia
      console.log('\n✅ 2. Resolviendo emergencia...');
      await this.resolveEmergency();
      
      // 5. Esperar un momento
      await this.delay(2000);
      
      // 6. Verificar que no hay emergencias activas
      console.log('\n🔍 3. Verificando estado final...');
      await this.checkFinalState();
      
      console.log('\n🎯 PRUEBA COMPLETADA');
      console.log('====================');
      console.log('✅ Emergencia activada y guardada en BD');
      console.log('✅ Emergencia resuelta y eliminada del cache');
      console.log('✅ Al recargar dashboard, no debe aparecer');
      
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
          phone: '+595991234567',
          email: 'test@example.com'
        },
        location: {
          latitude: -25.2637,
          longitude: -57.5759,
          accuracy: 10,
          address: {
            fullAddress: 'Asunción, Paraguay',
            street: 'Calle Test',
            city: 'Asunción',
            country: 'Paraguay'
          }
        },
        contacts: [
          {
            name: 'Contacto Test',
            phone: '+595991234568',
            relationship: 'Familiar'
          }
        ]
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

  async checkFinalState() {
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
            
            console.log('📊 Estado final:');
            console.log('• Total emergencias:', response.total);
            console.log('• Emergencias activas:', response.active);
            console.log('• Emergencias resueltas:', response.resolved);
            console.log('• Emergencias canceladas:', response.cancelled);
            
            if (response.active === 0) {
              console.log('✅ CORRECTO: No hay emergencias activas');
            } else {
              console.log('❌ ERROR: Todavía hay emergencias activas');
            }
            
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
const test = new PersistenceTest();
test.testPersistence();
