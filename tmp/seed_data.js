const EmergencyDatabase = require('../database');
const db = new EmergencyDatabase();

async function seedData() {
    console.log('🚀 Iniciando actualización de registros con datos realistas...');

    try {
        const emergencies = await db.getAllEmergencies();
        console.log(`📋 Procesando ${emergencies.length} registros...`);

        const names = [
            { f: 'Francisco', l: 'Escobar', d: '4.567.890', p: '+595 981 123 456', e: 'f.escobar@email.com' },
            { f: 'María', l: 'García', d: '3.123.456', p: '+595 971 987 654', e: 'm.garcia@email.com' },
            { f: 'Juan', l: 'Rodríguez', d: '5.678.901', p: '+595 961 456 789', e: 'j.rodriguez@email.com' },
            { f: 'Ana', l: 'Martínez', d: '2.345.678', p: '+595 991 321 654', e: 'a.martinez@email.com' },
            { f: 'Carlos', l: 'López', d: '1.234.567', p: '+595 982 789 123', e: 'c.lopez@email.com' }
        ];

        const medicals = [
            { bt: 'O+', al: 'Penicilina, Polvo', con: 'Hipertensión leve', med: 'Enalapril 10mg', ins: 'IPS / Santa Clara', doc: 'Dra. Beatriz Benítez', dph: '0981-555-123' },
            { bt: 'A-', al: 'Mariscos, Lactosa', con: 'Asma bronquial', med: 'Salbutamol (SOS)', ins: 'Asismed Platinum', doc: 'Dr. Ricardo Rojas', dph: '0971-444-987' },
            { bt: 'B+', al: 'Ninguna conocida', con: 'Diabetes Tipo II', med: 'Metformina 850mg', ins: 'SPS Seguros', doc: 'Dra. Claudia Cáceres', dph: '0961-333-456' },
            { bt: 'AB+', al: 'Aspirina, Polen', con: 'Arritmia controlada', med: 'Aspirina 100mg', ins: 'Migone Preferencial', doc: 'Dr. Sergio Silva', dph: '0991-222-333' }
        ];

        const neighborhoods = ['Centro Histórico', 'Villa Morra', 'Carmelitas', 'Sajonia', 'Barrio Obrero', 'Las Lomas'];
        const contactNames = ['Raúl Escobar (Padre)', 'Carmen García (Madre)', 'Luis Rodríguez (Hermano)', 'Elena Martínez (Esposa)'];

        for (let i = 0; i < emergencies.length; i++) {
            const emg = emergencies[i];
            const nameIdx = i % names.length;
            const medIdx = i % medicals.length;
            const hoodIdx = i % neighborhoods.length;
            const contactIdx = i % contactNames.length;

            const nameData = names[nameIdx];
            const medData = medicals[medIdx];

            // 1. Actualizar UserProfile
            emg.userProfile = {
                firstName: nameData.f,
                lastName: nameData.l,
                fullName: `${nameData.f} ${nameData.l}`,
                documentNumber: nameData.d,
                phoneNumber: nameData.p,
                email: nameData.e,
                emergencyContactName: contactNames[contactIdx],
                emergencyContactPhone: `+595 9${Math.floor(Math.random() * 90 + 10)} ${Math.floor(Math.random() * 900 + 100)} ${Math.floor(Math.random() * 900 + 100)}`
            };

            // 2. Actualizar MedicalProfile
            emg.medicalProfile = {
                bloodType: medData.bt,
                allergies: medData.al,
                medicalConditions: medData.con,
                medications: medData.med,
                insuranceInfo: medData.ins,
                doctorName: medData.doc,
                doctorContact: medData.dph,
                age: 25 + (i % 40)
            };

            // 3. Actualizar Location Address
            if (!emg.location.address || typeof emg.location.address !== 'object') {
                emg.location.address = {};
            }

            emg.location.address = {
                city: 'Asunción',
                neighborhood: neighborhoods[hoodIdx],
                fullAddress: emg.location.address.fullAddress || `${emg.location.address.street || 'Calle'} e/ ${emg.location.address.district || 'Avda.'}`,
                state: 'Central'
            };

            // Guardar actualización
            await db.updateEmergency(emg);

            if ((i + 1) % 10 === 0) {
                console.log(`✅ ${i + 1} registros actualizados...`);
            }
        }

        console.log('✨ Base de datos actualizada con éxito con datos ficticios realistas.');
        process.exit(0);

    } catch (error) {
        console.error('❌ Error durante el seeding:', error);
        process.exit(1);
    }
}

// Esperar a que la DB conecte
setTimeout(seedData, 1000);
