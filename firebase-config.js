
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import { getAuth } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import { getFirestore } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCB3YnhE2P4TH_eCRtyXfhequsktztT2Vo",
  authDomain: "student-personal-space.firebaseapp.com",
  projectId: "student-personal-space",
  storageBucket: "student-personal-space.firebasestorage.app",
  messagingSenderId: "341533629984",
  appId: "1:341533629984:web:143484869c3e388689e645"
};

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);

export { app, auth, db };
