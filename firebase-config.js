
import {
    initializeApp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getAuth
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    getFirestore
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    initializeAppCheck,
    ReCaptchaEnterpriseProvider
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app-check.js";

import {
    getAI,
    GoogleAIBackend
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-ai.js";


// FIREBASE CONFIGURATION

const firebaseConfig = {

    apiKey: "AIzaSyCB3YnhE2P4TH_eCRtyXfhequsktztT2Vo",

    authDomain: "student-personal-space.firebaseapp.com",

    projectId: "student-personal-space",

    storageBucket: "student-personal-space.firebasestorage.app",

    messagingSenderId: "341533629984",

    appId: "1:341533629984:web:143484869c3e388689e645"

};


// INITIALISE FIREBASE

const app = initializeApp(firebaseConfig);


// FIREBASE APP CHECK

const appCheck = initializeAppCheck(app, {

    provider: new ReCaptchaEnterpriseProvider(
        "6LdMOTsuAAAAAMp0D0JhJgd4l6Fyx4kgiyz1qssm"
    ),

    isTokenAutoRefreshEnabled: true

});


// AUTHENTICATION

const auth = getAuth(app);


// FIRESTORE DATABASE

const db = getFirestore(app);


// GEMINI AI LOGIC

const ai = getAI(app, {

    backend: new GoogleAIBackend()

});


// EXPORT SERVICES

export {

    app,
    auth,
    db,
    appCheck,
    ai

};
