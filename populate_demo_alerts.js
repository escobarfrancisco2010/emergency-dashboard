const EmergencyDatabase = require('./database');
const crypto = require('crypto');

const db = new EmergencyDatabase();

async function populateDemoAlerts() {
    console.log('🗺️ Generando alertas adicionales de Demo en distintas ciudades...');

    const alerts = [
        {
            id: `demo_${Date.now()}_mra`,
            triggerType: 'fire',
            status: 'active',
            activatedAt: new Date(Date.now() - 10 * 60000).toISOString(),
            location: {
                latitude: -25.2155,
                longitude: -57.5303,
                accuracy: 15,
                address: {
                    city: 'Mariano Roque Alonso',
                    state: 'Central',
                    country: 'Paraguay',
                    fullAddress: 'Shopping Mariano, Mariano Roque Alonso, Paraguay'
                }
            },
            userProfile: { name: 'Juan Escobar', phone: '+595991111111' },
            medicalProfile: {},
            contacts: []
        },
        {
            id: `demo_${Date.now()}_fdm`,
            triggerType: 'medical',
            status: 'attending',
            activatedAt: new Date(Date.now() - 45 * 60000).toISOString(),
            attendedAt: new Date(Date.now() - 40 * 60000).toISOString(),
            attendanceNotes: 'Ambulancia en camino',
            attendingOperator: 'Admin',
            location: {
                latitude: -25.3255,
                longitude: -57.5501,
                accuracy: 10,
                address: {
                    city: 'Fernando de la Mora',
                    state: 'Central',
                    country: 'Paraguay',
                    fullAddress: 'Av. Mariscal López, Fernando de la Mora'
                }
            },
            userProfile: { name: 'Lucía Fernández', phone: '+595992222222' },
            medicalProfile: { bloodType: 'O+' },
            contacts: []
        },
        {
            id: `demo_${Date.now()}_luque`,
            triggerType: 'panic_button',
            status: 'active',
            activatedAt: new Date(Date.now() - 5 * 60000).toISOString(),
            location: {
                latitude: -25.2675,
                longitude: -57.4904,
                accuracy: 5,
                address: {
                    city: 'Luque',
                    state: 'Central',
                    country: 'Paraguay',
                    fullAddress: 'Aeropuerto Silvio Pettirossi, Luque'
                }
            },
            userProfile: { name: 'Carlos Díaz', phone: '+595993333333' },
            medicalProfile: {},
            contacts: []
        },
        {
            id: `demo_${Date.now()}_capiata`,
            triggerType: 'accident',
            status: 'resolved',
            activatedAt: new Date(Date.now() - 120 * 60000).toISOString(),
            resolvedAt: new Date(Date.now() - 60 * 60000).toISOString(),
            resolutionNotes: 'Accidente de tránsito cerrado sin heridos graves.',
            location: {
                latitude: -25.3456,
                longitude: -57.4428,
                accuracy: 25,
                address: {
                    city: 'Capiatá',
                    state: 'Central',
                    country: 'Paraguay',
                    fullAddress: 'Ruta 2, Km 20, Capiatá'
                }
            },
            userProfile: { name: 'Andrea Gómez', phone: '+595994444444' },
            medicalProfile: {},
            contacts: []
        },
        {
            id: `demo_${Date.now()}_sanber`,
            triggerType: 'theft',
            status: 'cancelled',
            activatedAt: new Date(Date.now() - 200 * 60000).toISOString(),
            cancelledAt: new Date(Date.now() - 195 * 60000).toISOString(),
            cancellationReason: 'Falsa alarma / Botón presionado accidentalmente',
            location: {
                latitude: -25.3090,
                longitude: -57.3013,
                accuracy: 10,
                address: {
                    city: 'San Bernardino',
                    state: 'Cordillera',
                    country: 'Paraguay',
                    fullAddress: 'Plaza General Bernardino Caballero, San Bernardino'
                }
            },
            userProfile: { name: 'Marcos López', phone: '+595995555555' },
            medicalProfile: {},
            contacts: []
        }
    ];

    for (const alert of alerts) {
        try {
            if (alert.status === 'active') {
                await db.createEmergency(alert);
            } else {
                // Create first then update to avoid missing fields if any
                const initial = { ...alert, status: 'active', resolvedAt: null, cancelledAt: null, attendedAt: null };
                await db.createEmergency(initial);
                await db.updateEmergency(alert);
            }
            console.log(`✅ Emengencia ${alert.status} generada en ${alert.location.address.city}`);
        } catch (e) {
            console.log('Error injecting', alert.id, e);
        }
    }

    // Esperar un poco a que termine el flush de SQLite
    setTimeout(() => {
        db.close();
        console.log('🚀 Terminado. Refresca el panel del Dashboard.');
    }, 1000);
}

// Retrasar 1s para asegurar que la DB esté conectada
setTimeout(() => populateDemoAlerts(), 1000);
