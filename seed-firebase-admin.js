const { db, admin } = require('./backend/config/firebase-config');
const bcrypt = require('bcryptjs');

async function seedAdmin() {
  const username = 'admin';
  const password = 'admin123';
  const hashedPassword = await bcrypt.hash(password, 10);

  console.log(`🚀 Provisioning admin user "${username}" in new Firestore project...`);

  try {
    const adminsRef = db.collection('admins');
    const snapshot = await adminsRef.where('username', '==', username).get();

    if (snapshot.empty) {
      await adminsRef.add({
        username,
        password: hashedPassword,
        role: 'admin',
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
      console.log('✅ Admin user created successfully in Firestore!');
    } else {
      console.log('ℹ️ Admin user already exists in Firestore.');
      // Optional: Update password if needed
      // const docId = snapshot.docs[0].id;
      // await adminsRef.doc(docId).update({ password: hashedPassword });
    }
    process.exit(0);
  } catch (error) {
    console.error('❌ Error provisioning admin:', error.message);
    process.exit(1);
  }
}

seedAdmin();
