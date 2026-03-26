
const emergencyService = require('./backend/services/EmergencyService');
const SettingsModel = require('./backend/models/SettingsModel');

async function testBackendPayload() {
  console.log('🧪 Testing Backend Payload...');
  
  // Ensure we are in bypass mode if that's what's expected
  const bypass = await SettingsModel.get('bypass_firebase');
  console.log('Bypass Firebase Setting:', bypass);

  const activeEmergencies = emergencyService.getActiveEmergencies();
  const recentEmergencies = await emergencyService.getAllEmergencies(1, 300);
  
  console.log('Active Emergencies Count:', activeEmergencies.length);
  console.log('Recent Emergencies Count:', recentEmergencies.length);
  
  const all = [...activeEmergencies, ...recentEmergencies];
  const unique = Array.from(new Map(all.map(e => [e.id, e])).values());
  
  console.log('Total Unique Emergencies:', unique.length);
  
  const resolved = unique.filter(e => e.status === 'resolved');
  console.log('Resolved Emergencies IDs:', resolved.map(e => e.id));
  console.log('Resolved Count:', resolved.length);
  
  resolved.forEach(e => {
    console.log(`- ${e.id}: [${e.location?.latitude}, ${e.location?.longitude}]`);
  });
}

testBackendPayload().then(() => process.exit(0));
