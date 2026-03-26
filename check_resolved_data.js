
const { db } = require('./backend/config/firebase-config');
const config = require('./backend/config/app-config');

async function checkResolvedEmergencies() {
  console.log('🔍 Checking resolved emergencies in Firestore...');
  try {
    const snapshot = await db.collection(config.collections.emergencies)
      .where('status', '==', 'resolved')
      .get();
    
    console.log(`Found ${snapshot.size} resolved emergencies.`);
    
    snapshot.forEach(doc => {
      const data = doc.data();
      console.log(`- ID: ${doc.id}`);
      console.log(`  Location: ${JSON.stringify(data.location)}`);
      if (data.location && typeof data.location.latitude === 'number' && typeof data.location.longitude === 'number') {
        console.log(`  ✅ VALID LOCATION`);
      } else {
        console.log(`  ❌ INVALID LOCATION`);
      }
    });
  } catch (error) {
    console.error('Error:', error);
  }
}

checkResolvedEmergencies();
