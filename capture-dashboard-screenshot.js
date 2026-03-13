/**
 * Script para capturar automáticamente un screenshot del dashboard
 * Para usarlo: node capture-dashboard-screenshot.js
 */

const puppeteer = require('puppeteer');
const path = require('path');

async function captureScreenshot() {
    console.log('📸 Iniciando captura de screenshot del dashboard...\n');
    
    let browser;
    try {
        // Lanzar navegador
        console.log('🌐 Abriendo navegador...');
        browser = await puppeteer.launch({
            headless: false, // Visible para ver el proceso
            defaultViewport: {
                width: 1920,
                height: 1200
            }
        });

        const page = await browser.newPage();
        
        // Navegar al dashboard
        console.log('🔗 Navegando a http://localhost:3002...');
        await page.goto('http://localhost:3002', {
            waitUntil: 'networkidle0',
            timeout: 30000
        });

        // Esperar un poco para que cargue completamente
        await page.waitForTimeout(2000);

        // Hacer login si es necesario (verificar si existe el formulario)
        const loginFormExists = await page.$('input[type="password"]');
        
        if (loginFormExists) {
            console.log('🔐 Detectado formulario de login, iniciando sesión...');
            
            // Llenar credenciales
            await page.type('input[type="text"], input[name="username"]', 'admin');
            await page.type('input[type="password"]', 'admin123');
            
            // Hacer clic en el botón de login
            await page.click('button[type="submit"]');
            
            // Esperar navegación
            await page.waitForNavigation({ waitUntil: 'networkidle0' });
            console.log('✅ Login exitoso');
            
            // Esperar a que cargue el dashboard
            await page.waitForTimeout(3000);
        }

        // Verificar si hay emergencias (si no, mostrar aviso)
        const emergencyCards = await page.$$('[class*="emergency"], [class*="Emergency"]');
        
        if (emergencyCards.length === 0) {
            console.log('\n⚠️  ADVERTENCIA: No se detectaron emergencias activas en el dashboard.');
            console.log('   Para mejor resultado, ejecuta primero: node create-test-emergency.js\n');
        } else {
            console.log(`✅ Detectadas ${emergencyCards.length} tarjetas de emergencia`);
        }

        // Capturar screenshot
        const screenshotPath = path.join(__dirname, '..', 'dashboard_web.png');
        
        console.log('\n📸 Capturando screenshot...');
        await page.screenshot({
            path: screenshotPath,
            fullPage: false, // Solo viewport visible
            type: 'png'
        });

        console.log(`✅ Screenshot guardado en: ${screenshotPath}`);
        
        // Información adicional
        console.log('\n📊 Información de la captura:');
        console.log(`   • Resolución: 1920 x 1200 px`);
        console.log(`   • Formato: PNG`);
        console.log(`   • Ubicación: ${screenshotPath}`);
        
        console.log('\n✨ Próximos pasos:');
        console.log('   1. Abre: C:\\Users\\escob\\workspace\\presentacion-policia-nacional.html');
        console.log('   2. Busca la línea con id="dashboard-screenshot"');
        console.log('   3. Cambia el src a: src="dashboard_web.png"');
        console.log('   4. Guarda y recarga la presentación');

    } catch (error) {
        console.error('\n❌ Error capturando screenshot:', error.message);
        
        if (error.message.includes('ERR_CONNECTION_REFUSED')) {
            console.log('\n💡 Solución: Asegúrate de que el servidor esté corriendo:');
            console.log('   npm run server');
            console.log('   npm run start:3002');
        }
        
        if (error.message.includes('Puppeteer')) {
            console.log('\n💡 Solución: Instala Puppeteer:');
            console.log('   npm install puppeteer');
        }
    } finally {
        if (browser) {
            await browser.close();
        }
    }
}

// Ejecutar
captureScreenshot();

