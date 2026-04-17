// Import the functions you need from the SDKs you need
import { initializeApp, getApps } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { getFunctions } from "firebase/functions";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDdrmZKjxmekMBtUG0ATmUByajspnHk6r8",
  authDomain: "wave-88bff.firebaseapp.com",
  projectId: "wave-88bff",
  storageBucket: "wave-88bff.firebasestorage.app",
  messagingSenderId: "695704980999",
  appId: "1:695704980999:web:7d620ecb8e4b7f6d81e4a2",
  measurementId: "G-TEKW21GGPG"
};

// Initialize Firebase (prevent re-initialization in dev with hot reload)
const app = !getApps().length ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Analytics only in browser environment
let analytics = null;
if (typeof window !== "undefined") {
  isSupported().then((supported) => {
    if (supported) {
      analytics = getAnalytics(app);
    }
  });
}

const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);
const functions = getFunctions(app);
const googleProvider = new GoogleAuthProvider();

export { app, db, auth, storage, functions, googleProvider, analytics };
