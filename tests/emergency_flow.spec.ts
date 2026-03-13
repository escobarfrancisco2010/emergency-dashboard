import { test, expect } from '@playwright/test';
import { io } from 'socket.io-client';

test.describe('Emergency Flow Integration', () => {
    test('Complete flow: Mobile Alert -> Dashboard Reception -> Resolve', async ({ page }) => {
        test.slow();
        console.log('--- Iniciando Test ---');

        console.log('1. Navegando al origen...');
        await page.goto('/');

        const loginInput = page.locator('input[placeholder="ID de operador"]');
        if (await loginInput.isVisible()) {
            console.log('   Logueando admin/admin123...');
            await loginInput.fill('admin');
            await page.fill('input[placeholder="••••••••"]', 'admin123');
            await page.click('button:has-text("ACCEDER AL COMANDO")');
        }

        console.log('3. Esperando Dashboard...');
        await expect(page.locator('h1:has-text("Command Center")')).toBeVisible();

        console.log('4. Conectando Socket móvil...');
        const mobileSocket = io('http://localhost:3001/mobile', {
            transports: ['websocket'],
        });

        const userName = `Automation ${Date.now()}`;
        const emergencyId = `test_${Date.now()}`;
        const shortId = emergencyId.split('_')[1];

        console.log(`5. Enviando alerta para ${userName} (#${shortId})...`);
        await new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error('Socket timeout')), 10000);
            mobileSocket.on('connect', () => {
                mobileSocket.emit('message', {
                    type: 'emergency_activated',
                    emergencyId: emergencyId,
                    triggerType: 'panic_button',
                    userProfile: { fullName: userName, phone: '+595981000000' },
                    location: { latitude: -25.2867, longitude: -57.6470, accuracy: 10, address: { city: 'Asunción' } },
                    timestamp: new Date().toISOString()
                });
                resolve();
            });
        });

        console.log('6. Esperando Toast notification...');
        await expect(page.getByText(userName).first()).toBeVisible({ timeout: 20000 });

        console.log('7. Expandiendo panel si es necesario...');
        const panelHeader = page.getByText('Alertas Activas');
        await panelHeader.click();

        console.log('8. Buscando botón GESTIONAR...');
        // Buscamos el botón GESTIONAR que esté asociado al nombre del usuario
        const manageButton = page.locator('div').filter({ hasText: userName }).getByRole('button', { name: 'GESTIONAR' }).first();
        await expect(manageButton).toBeVisible({ timeout: 15000 });
        await manageButton.click();

        console.log('9. Interactuando en Modal...');
        await expect(page.getByText('Detalle de Emergencia')).toBeVisible();

        const iniciarGestionBtn = page.getByRole('button', { name: 'Iniciar Gestión' });
        if (await iniciarGestionBtn.isVisible()) {
            await iniciarGestionBtn.click();
        }

        console.log('10. Rellenando notas...');
        const notesArea = page.locator('textarea[id="emergency-notes"]');
        await notesArea.fill('Test completado por Playwright.');

        console.log('11. Finalizando emergencia...');
        const resolveButton = page.getByRole('button', { name: 'Finalizar' });
        await expect(resolveButton).toBeEnabled();
        await resolveButton.click();

        console.log('12. Validando éxito...');
        await expect(page.getByText(/exitosa/i)).toBeVisible();
        console.log('--- Test Finalizado con Éxito ---');

        mobileSocket.disconnect();
    });
});
