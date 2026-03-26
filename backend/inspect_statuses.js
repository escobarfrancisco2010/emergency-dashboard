const { db } = require('./config/firebase-config');
const config = require('./config/app-config');
async function inspect() {
  const s = await db.collection('emergency_history').get();
  const statuses = {};
  s.forEach(d => {
    const st = d.data().status;
    statuses[st] = (statuses[st] || 0) + 1;
  });
  console.log('Statuses found:', JSON.stringify(statuses, null, 2));
  process.exit(0);
}
inspect();
