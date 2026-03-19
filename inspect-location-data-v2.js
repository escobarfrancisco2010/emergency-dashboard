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
  console.log('🧪 Inspecting emergency location data in Firestore...');
  try {
    const snapshot = await db.collection('emergencies').orderBy('activatedAt', 'desc').limit(5).get();
    if (snapshot.empty) {
      console.log('❓ No emergencies found.');
    } else {
      snapshot.forEach(doc => {
        const data = doc.data();
        console.log(`--- Emergency ID: ${doc.id} ---`);
        console.log(`Status: ${data.status}`);
        console.log(`Trigger: ${data.triggerType}`);
        console.log('Address Object:', JSON.stringify(data.location?.address || {}, null, 2));
        console.log(`User Profile City: ${data.userProfile?.city || 'N/A'}`);
        console.log(`User Profile Neighborhood: ${data.userProfile?.neighborhood || 'N/A'}`);
        console.log('--------------------------');
      });
    }
  } catch (e) {
    console.error('❌ Error during inspection:', e);
  }
  process.exit(0);
}

inspectEmergencies();
