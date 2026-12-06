
import { auth, db } from "./firebase-config.js";

import {
    doc,
    getDoc,
    setDoc,
    getDocs,
    collection,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const TEACHER_UID =
    "KeJvbOCSSMf3XuzNh2gs4uNnGUR2";

const pendingSaves = new Map();


// ==========================================
// CURRENT STUDENT
// ==========================================

async function getStudent() {

    const user = auth.currentUser;

    if (!user) {

        throw new Error("Please sign in.");

    }

    const snapshot = await getDoc(

        doc(db, "users", user.uid)

    );

    if (!snapshot.exists()) {

        throw new Error("Student profile not found.");

    }

    const profile = snapshot.data();

    if (

        profile.role !== "student" ||

        profile.status !== "active"

    ) {

        throw new Error("Student access required.");

    }

    return {

        uid: user.uid,

        programme:
            profile.programme || "ielts-eap"

    };

}


// ==========================================
// ACTIVITY IDENTIFIER
// ==========================================

function getActivityId(module, activity) {

    const id = `${module}__${activity}`;

    if (!module || !activity) {

        throw new Error("Invalid activity identifier.");

    }

    return encodeURIComponent(id);

}


// ==========================================
// SAVE LEARNING PROGRESS
// ==========================================

export async function saveProgress({

    module,

    activity,

    title,

    currentIndex = 0,

    totalItems = 1,

    completedItems = 0,

    status = "in-progress",

    state = {}

}) {

    const student = await getStudent();

    const activityId = getActivityId(

        module,

        activity

    );

    const reference = doc(

        db,

        "studentProgress",

        student.uid,

        "activities",

        activityId

    );

    const total = Number(totalItems);

    if (

        !Number.isInteger(total) ||

        total < 1 ||

        total > 1000

    ) {

        throw new Error("Invalid activity size.");

    }

    if (

        !state ||

        typeof state !== "object" ||

        Array.isArray(state)

    ) {

        throw new Error("Invalid progress state.");

    }

    if (

        Object.keys(state).length > 30 ||

        JSON.stringify(state).length > 200000

    ) {

        throw new Error("Progress data is too large.");

    }

    const index = Math.min(

        total - 1,

        Math.max(0, Math.trunc(Number(currentIndex) || 0))

    );

    const completed = Math.min(

        total,

        Math.max(0, Math.trunc(Number(completedItems) || 0))

    );

    const payload = {

        studentId: student.uid,

        activityId,

        programme: student.programme,

        module: String(module),

        title: String(title || activity),

        status: status === "completed"
            ? "completed"
            : "in-progress",

        currentIndex: index,

        totalItems: total,

        completedItems: completed,

        state

    };

    const key = `${student.uid}/${activityId}`;

    const previous = pendingSaves.get(key)
        || Promise.resolve();

    const next = previous

        .catch(() => {})

        .then(async () => {

            if (auth.currentUser?.uid !== student.uid) {

                throw new Error("Account changed.");

            }

            await setDoc(reference, {

                ...payload,

                updatedAt: serverTimestamp()

            });

            return true;

        });

    pendingSaves.set(key, next);

    try {

        return await next;

    } finally {

        if (pendingSaves.get(key) === next) {

            pendingSaves.delete(key);

        }

    }

}


// ==========================================
// LOAD PREVIOUS PROGRESS
// ==========================================

export async function loadProgress(

    module,

    activity

) {

    const student = await getStudent();

    const activityId = getActivityId(

        module,

        activity

    );

    const key = `${student.uid}/${activityId}`;

    if (pendingSaves.has(key)) {

        await pendingSaves.get(key);

    }

    const snapshot = await getDoc(

        doc(

            db,

            "studentProgress",

            student.uid,

            "activities",

            activityId

        )

    );

    if (!snapshot.exists()) {

        return null;

    }

    const progress = snapshot.data();

    if (progress.programme !== student.programme) {

        return null;

    }

    return progress;

}


// ==========================================
// MARK ACTIVITY COMPLETED
// ==========================================

export async function completeProgress(data) {

    return saveProgress({

        ...data,

        currentIndex: data.totalItems - 1,

        completedItems: data.totalItems,

        status: "completed"

    });

}


// ==========================================
// CALCULATE COMPLETION PERCENTAGE
// ==========================================

export function progressPercentage(progress) {

    if (!progress?.totalItems) {

        return 0;

    }

    return Math.min(

        100,

        Math.round(

            progress.completedItems /

            progress.totalItems * 100

        )

    );

}


// ==========================================
// STUDENT ACTIVITY HISTORY
// ==========================================

export async function getMyProgress() {

    const student = await getStudent();

    const snapshot = await getDocs(

        collection(

            db,

            "studentProgress",

            student.uid,

            "activities"

        )

    );

    return snapshot.docs

        .map(item => ({

            id: item.id,

            ...item.data()

        }))

        .filter(item =>

            item.programme === student.programme

        );

}


// ==========================================
// TEACHER: STUDENT PROGRESS REPORT
// ==========================================

export async function getStudentProgress(studentId) {

    const user = auth.currentUser;

    if (!user || user.uid !== TEACHER_UID) {

        throw new Error("Teacher access required.");

    }

    const profile = await getDoc(

        doc(db, "users", user.uid)

    );

    if (

        !profile.exists() ||

        profile.data().role !== "teacher" ||

        profile.data().status !== "active"

    ) {

        throw new Error("Teacher access denied.");

    }

    const snapshot = await getDocs(

        collection(

            db,

            "studentProgress",

            studentId,

            "activities"

        )

    );

    return snapshot.docs.map(item => ({

        id: item.id,

        ...item.data(),

        percentage: progressPercentage(item.data())

    }));

}
