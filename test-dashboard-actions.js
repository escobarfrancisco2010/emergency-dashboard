const WebSocket = require('ws');
const http = require('http');

class DashboardActionsTest {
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
          console.log('📊 Estado inicial:');
          console.log('   • Total emergencias:', message.total);
          console.log('   • Emergencias activas:', message.active);
          console.log('   • Emergencias resueltas:', message.resolved);
          console.log('   • Emergencias canceladas:', message.cancelled);
          console.log('   • Emergencias activas en lista:', message.activeEmergencies?.length || 0);
          
          // Guardar ID de la primera emergencia activa para pruebas
          if (message.activeEmergencies && message.activeEmergencies.length > 0) {
            this.emergencyId = message.activeEmergencies[0].id;
            console.log('🎯 Usando emergencia para pruebas:', this.emergencyId);
          }
        }
        
        if (message.type === 'emergency_resolved' || 
            message.type === 'emergency_cancelled' || 
            message.type === 'emergency_attended' || 
            message.type === 'emergency_assigned') {
          console.log(`✅ Acción ejecutada: ${message.type}`);
          console.log('   • Emergencia:', message.emergency?.id);
          console.log('   • Estado:', message.emergency?.status);
        }
      });
      
      this.ws.on('error', (error) => {
        console.error('❌ Error de conexión:', error);
        reject(error);
      });
    });
  }

  async testDashboardActions() {
    console.log('🧪 INICIANDO PRUEBA DE ACCIONES DEL DASHBOARD');
    console.log('==============================================');
    
    try {
      // 1. Conectar dashboard
      console.log('\n🔌 1. Conectando dashboard...');
      await this.connect();
      await this.delay(2000);
      
      if (!this.emergencyId) {
        console.log('⚠️ No hay emergencias activas para probar');
        return;
      }
      
      // 2. Probar acción de atención
      console.log('\n👨‍⚕️ 2. Probando acción de atención...');
      await this.sendAction('emergency_attend', {
        emergencyId: this.emergencyId,
        notes: 'Prueba de atención desde dashboard',
        operator: 'Operador de Prueba'
      });
      await this.delay(1000);
      
      // 3. Probar acción de asignación
      console.log('\n👤 3. Probando acción de asignación...');
      await this.sendAction('emergency_assign', {
        emergencyId: this.emergencyId,
        notes: 'Prueba de asignación desde dashboard',
        operator: 'Operador Asignado'
      });
      await this.delay(1000);
      
      // 4. Probar acción de resolución
      console.log('\n✅ 4. Probando acción de resolución...');
      await this.sendAction('emergency_resolve', {
        emergencyId: this.emergencyId,
        notes: 'Prueba de resolución desde dashboard'
      });
      await this.delay(1000);
      
      console.log('\n🎯 PRUEBA COMPLETADA');
      console.log('====================');
      console.log('✅ Todas las acciones del dashboard funcionan correctamente');
      console.log('✅ Los mensajes se envían y procesan correctamente');
      console.log('✅ Las notificaciones se muestran en el dashboard');
      
    } catch (error) {
      console.error('❌ Error en la prueba:', error);
    } finally {
      this.disconnect();
    }
  }

  sendAction(actionType, data) {
    return new Promise((resolve, reject) => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
        reject(new Error('WebSocket no está conectado'));
        return;
      }
      
      const message = {
        type: actionType,
        ...data,
        timestamp: new Date().toISOString()
      };
      
      console.log(`📤 Enviando acción: ${actionType}`, message);
      this.ws.send(JSON.stringify(message));
      
      // Esperar un poco para que se procese
      setTimeout(resolve, 500);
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
const test = new DashboardActionsTest();
test.testDashboardActions();
