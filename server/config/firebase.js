const admin = require('firebase-admin');
const dotenv = require('dotenv');

dotenv.config();

let firebaseApp;
const hasServiceAccount = process.env.FIREBASE_PRIVATE_KEY &&
  process.env.FIREBASE_PRIVATE_KEY !== 'your-firebase-private-key';

try {
  if (hasServiceAccount) {
    const serviceAccount = {
      projectId: process.env.FIREBASE_PROJECT_ID || 'fundsure-94a1a',
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    };
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  } else {
    firebaseApp = admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      projectId: process.env.FIREBASE_PROJECT_ID || 'fundsure-94a1a',
    });
  }
} catch (error) {
  try {
    // Fallback: initialize without credentials (enough for verifyIdToken)
    firebaseApp = admin.initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID || 'fundsure-94a1a',
    });
  } catch (finalErr) {
    console.warn('Firebase not fully configured. Using demo mode with local file storage fallback.');
    console.warn(`Error: ${finalErr.message}`);
  }
}

const db = admin.firestore ? admin.firestore() : null;
const auth = admin.auth ? admin.auth() : null;

module.exports = { admin, db, auth, firebaseApp };
