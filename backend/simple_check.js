const { db } = require('./config/firebase-config');
async function check() {
  const d = (await db.collection('stats').doc('global').get()).data();
  console.log(`TOTAL:${d.total} ACTIVE:${d.active} ATTENDING:${d.attending} RESOLVED:${d.resolved} CANCELLED:${d.cancelled}`);
  process.exit(0);
}
check();
