const config = {
  geo: {
    nominatimUrl: process.env.NOMINATIM_URL || 'https://nominatim.openstreetmap.org/reverse',
    userAgent: process.env.GEO_USER_AGENT || 'EmergencyDashboard/1.0 (escobarf@gmail.com)'
  },
  emergency: {
    idPrefix: 'emergency_',
    defaultTriggerType: 'manual',
    validStatuses: ['active', 'attending', 'pending_confirmation', 'resolved', 'cancelled']
  },
  triggerNames: {
    'panic_button': 'Botón de Pánico',
    'medical': 'Emergencia Médica',
    'accident': 'Accidente',
    'fire': 'Incendio',
    'theft': 'Robo'
  },
  collections: {
    emergencies: 'emergency_history',
    notifications: 'notifications',
    admins: 'admins',
    locationHistory: 'locationHistory'
  }
};

module.exports = config;
