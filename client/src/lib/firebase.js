import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

const firebaseConfig = {
  apiKey: "AIzaSyBzs_Ter1CXvFK8idK4gAxQ5tbo2-9cc-U",
  authDomain: "fundsure-94a1a.firebaseapp.com",
  projectId: "fundsure-94a1a",
  storageBucket: "fundsure-94a1a.firebasestorage.app",
  messagingSenderId: "879575782902",
  appId: "1:879575782902:web:3533943ada6cb79646e3d7",
  measurementId: "G-WKRXCWRV79"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export { auth, googleProvider, signInWithPopup };
