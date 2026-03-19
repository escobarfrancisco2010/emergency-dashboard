const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

// Path to service account
const serviceAccountPath = path.join(__dirname, 'firebase-service-account.json');
const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function inspectEmergencies() {
  const output = [];
  output.push('🧪 Inspecting emergency location data in Firestore...');
  try {
    const snapshot = await db.collection('emergencies').orderBy('activatedAt', 'desc').limit(5).get();
    if (snapshot.empty) {
      output.push('❓ No emergencies found.');
    } else {
      snapshot.forEach(doc => {
        const data = doc.data();
        output.push(`--- Emergency ID: ${doc.id} ---`);
        output.push(`Status: ${data.status}`);
        output.push(`Trigger: ${data.triggerType}`);
        output.push(`Address Object: ${JSON.stringify(data.location?.address || {}, null, 2)}`);
        output.push(`User Profile City: ${data.userProfile?.city || 'N/A'}`);
        output.push(`User Profile Neighborhood: ${data.userProfile?.neighborhood || 'N/A'}`);
        output.push('--------------------------');
      });
    }
  } catch (e) {
    output.push(`❌ Error during inspection: ${e.message}`);
  }
  
  fs.writeFileSync('inspection-results.txt', output.join('\n'));
  console.log('✅ Inspection results written to inspection-results.txt');
  process.exit(0);
}

inspectEmergencies();
