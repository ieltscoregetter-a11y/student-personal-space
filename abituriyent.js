
import { auth, db } from "./firebase-config.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    getDoc,
    collection,
    getDocs,
    query,
    where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";


const TEACHER_UID = "KeJvbOCSSMf3XuzNh2gs4uNnGUR2";

const $ = id => document.getElementById(id);

let currentUser = null;
let teacherPreview = false;
let lessons = [];
let accessVersion = 0;


// ==========================================
// SAFE DOM HELPERS
// ==========================================

function el(tag, text, className) {

    const item = document.createElement(tag);

    if (text !== undefined) {
        item.textContent = String(text);
    }

    if (className) {
        item.className = className;
    }

    return item;

}

function createButton(text, handler) {

    const button = el("button", text, "primary");

    button.type = "button";

    button.onclick = handler;

    return button;

}


// ==========================================
// NAVIGATION
// ==========================================

const pageTitles = {

    dashboard: "Dashboard",

    profile: "My Profile",

    grammar: "Grammar Centre",

    reading: "Reading Centre",

    listening: "Listening Lab",

    vocabulary: "Vocabulary Centre",

    writing: "Writing Academy",

    collection1: "Test Toplusu I",

    collection2: "Test Toplusu II",

    tests: "Topic Tests",

    mock: "Mock Examination Centre",

    ai: "Smart Learning",

    mistakes: "Mistake Bank",

    progress: "My Progress",

    homework: "Homework",

    feedback: "Teacher Feedback"

};


function openPage(page) {

    if ($("academyApp").hidden) return;

    if (!pageTitles[page] || !$(page)) return;

    document.querySelectorAll(".page")

        .forEach(item => {

            item.classList.toggle(
                "active",
                item.id === page
            );

        });

    document.querySelectorAll("[data-page]")

        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === page
            );

        });

    $("currentPageTitle").textContent =
        pageTitles[page];

    if (window.innerWidth <= 950) {

        setSidebar(false);

    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


function setSidebar(open) {

    document.body.classList.toggle(
        "sidebar-closed",
        !open
    );

    $("menuToggle").setAttribute(
        "aria-expanded",
        String(open)
    );

    $("menuBackdrop").hidden =
        !open || window.innerWidth > 950;

}


$("menuToggle").onclick = () => {

    setSidebar(

        document.body.classList.contains(
            "sidebar-closed"
        )

    );

};


$("menuBackdrop").onclick = () => {

    setSidebar(false);

};


document.addEventListener("click", event => {

    const target = event.target.closest(
        "[data-page],[data-open]"
    );

    if (!target) return;

    const page =
        target.dataset.page ||
        target.dataset.open;

    openPage(page);

});


window.addEventListener("resize", () => {

    if (window.innerWidth > 950) {

        $("menuBackdrop").hidden = true;

    }

});


setSidebar(window.innerWidth > 950);


// ==========================================
// ACCOUNT ACCESS
// ==========================================

onAuthStateChanged(auth, async user => {

    const version = ++accessVersion;

    currentUser = null;

    teacherPreview = false;

    lessons = [];

    $("academyApp").hidden = true;

    $("accessScreen").hidden = false;

    $("accessMessage").textContent =
        "Hesabınız yoxlanılır...";

    document.getElementById(
        "academyLessonDialog"
    )?.remove();

    if (!user) {

        $("accessMessage").textContent =
            "Davam etmək üçün hesabınıza daxil olun.";

        return;

    }

    try {

        await user.reload();

        const snapshot = await getDoc(

            doc(db, "users", user.uid)

        );

        if (

            version !== accessVersion ||

            auth.currentUser?.uid !== user.uid

        ) return;

        if (!snapshot.exists()) {

            $("accessMessage").textContent =
                "Tələbə profili tapılmadı.";

            return;

        }

        const profile = snapshot.data();

        teacherPreview =

            user.uid === TEACHER_UID &&

            profile.role === "teacher" &&

            profile.status === "active";


        const approvedStudent =

            profile.role === "student" &&

            profile.status === "active" &&

            user.emailVerified &&

            profile.programme === "abituriyent";


        if (!approvedStudent && !teacherPreview) {

            $("accessMessage").textContent =

                "Bu bölmə yalnız təsdiqlənmiş Abituriyent tələbələri üçündür.";

            return;

        }

        currentUser = user;

        const name =

            profile.fullName ||

            profile.name ||

            profile.displayName ||

            user.displayName ||

            user.email?.split("@")[0] ||

            "Student";

        $("studentName").textContent = name;

        $("profileName").textContent = name;

        $("profileEmail").textContent =
            user.email || "";

        $("studentInitial").textContent =
            name.charAt(0).toUpperCase();

        $("profileInitial").textContent =
            name.charAt(0).toUpperCase();

        $("welcomeTitle").textContent =
            "Xoş gəlmisiniz, " + name + "!";

        if (teacherPreview) {

            $("welcomeTitle").textContent =
                "Teacher Preview";

        }

        $("accessScreen").hidden = true;

        $("academyApp").hidden = false;

        renderLearningCards();

        openPage("dashboard");

        await loadLessons(version);

    } catch (error) {

        if (version !== accessVersion) return;

        console.error("Academy access:", error);

        if (currentUser) {

            showLoadingError(error);

        } else {

            $("accessMessage").textContent =

                "Hesabı yoxlamaq mümkün olmadı: " +

                error.message;

        }

    }

});


// ==========================================
// SIGN OUT
// ==========================================

$("signOutButton").onclick = async () => {

    try {

        await signOut(auth);

        location.replace("./index.html");

    } catch (error) {

        alert(error.message);

    }

};


// ==========================================
// DASHBOARD LEARNING CARDS
// ==========================================

const subjects = [

    {
        id: "grammar",
        title: "Grammar",
        icon: "📘",
        color: "purple",
        description:
            "Qaydalar, nümunələr və qrammatik izahlar."
    },

    {
        id: "reading",
        title: "Reading",
        icon: "📖",
        color: "blue",
        description:
            "Mətnlər və imtahan tipli tapşırıqlar."
    },

    {
        id: "listening",
        title: "Listening",
        icon: "🎧",
        color: "green",
        description:
            "Audio materiallar və dinləmə məşqləri."
    },

    {
        id: "vocabulary",
        title: "Vocabulary",
        icon: "🔤",
        color: "orange",
        description:
            "Sözlər, sinonimlər və collocations."
    },

    {
        id: "writing",
        title: "Writing",
        icon: "✍️",
        color: "pink",
        description:
            "Yazı və tərcümə bacarıqları."
    },

    {
        id: "tests",
        title: "Topic Tests",
        icon: "📝",
        color: "teal",
        description:
            "Mövzular üzrə biliklərin yoxlanılması."
    }

];


function renderLearningCards() {

    const container = $("learningCards");

    container.replaceChildren();

    subjects.forEach(subject => {

        const card = el(
            "article",
            undefined,
            "learning-card"
        );

        card.append(

            el(
                "div",
                subject.icon,
                "card-icon " + subject.color
            ),

            el("h3", subject.title),

            el("p", subject.description),

            createButton(

                "Open Section →",

                () => openPage(subject.id)

            )

        );

        container.appendChild(card);

    });

}


// ==========================================
// LOAD PUBLISHED FIREBASE LESSONS
// ==========================================

async function loadLessons(version) {

    const lessonQuery = query(

        collection(db, "abituriyentLessons"),

        where("published", "==", true)

    );

    const snapshot = await getDocs(lessonQuery);

    if (

        version !== accessVersion ||

        !currentUser ||

        auth.currentUser?.uid !== currentUser.uid

    ) return;

    lessons = snapshot.docs.map(item => ({

        ...item.data(),

        id: item.id

    }));

    lessons.sort((a, b) =>

        String(a.title || "").localeCompare(
            String(b.title || "")
        )

    );

    renderAllLessons();

}


function showLoadingError(error) {

    [

        "grammarUnits",
        "readingContent",
        "listeningContent",
        "vocabularyContent",
        "writingContent",
        "collection1Topics",
        "collection2Topics"

    ].forEach(id => {

        emptyState(

            id,

            "Materialları yükləmək mümkün olmadı.",

            error.message

        );

    });

}


// ==========================================
// EMPTY STATE
// ==========================================

function emptyState(id, title, description) {

    const container = $(id);

    if (!container) return;

    container.replaceChildren();

    const card = el(
        "div",
        undefined,
        "empty-state"
    );

    card.append(

        el(
            "div",
            "📚",
            "empty-state-icon"
        ),

        el("h3", title),

        el("p", description)

    );

    container.appendChild(card);

}


// ==========================================
// RENDER ALL LESSONS
// ==========================================

function renderAllLessons() {

    const sections = {

        grammar: "grammarUnits",

        reading: "readingContent",

        listening: "listeningContent",

        vocabulary: "vocabularyContent",

        writing: "writingContent"

    };

    Object.entries(sections)

        .forEach(([category, id]) => {

            renderLessonCards(

                id,

                lessons.filter(
                    lesson => lesson.category === category
                )

            );

        });

    renderLessonCards(

        "collection1Topics",

        lessons.filter(
            lesson => lesson.collection === "collection1"
        )

    );

    renderLessonCards(

        "collection2Topics",

        lessons.filter(
            lesson => lesson.collection === "collection2"
        )

    );

    renderTestTopics();

    emptyState(

        "topicTests",

        "Mövzu testləri",

        "Müəllim testləri yayımladıqdan sonra burada görünəcək."

    );

    emptyState(

        "mockExams",

        "Sınaq imtahanları",

        "Sınaq imtahanları hələ əlavə edilməyib."

    );

    emptyState(

        "homeworkContent",

        "Homework",

        "Ev tapşırıqları bölməsi növbəti mərhələdə aktivləşdiriləcək."

    );

    emptyState(

        "feedbackContent",

        "Teacher Feedback",

        "Müəllim rəyləri bölməsi hazırlanır."

    );

    $("progressContent").replaceChildren(

        el("h2", "My Progress"),

        el(

            "p",

            "İnkişaf göstəriciləri test və qiymətləndirmə sistemi aktivləşdirildikdən sonra burada görünəcək."

        )

    );

}


// ==========================================
// LESSON CARDS
// ==========================================

function renderLessonCards(id, items) {

    const container = $(id);

    container.replaceChildren();

    if (!items.length) {

        emptyState(

            id,

            "Hələ dərs əlavə edilməyib",

            "Müəllim materialı yayımladıqdan sonra burada görünəcək."

        );

        return;

    }

    items.forEach((lesson, index) => {

        const card = el(

            "article",

            undefined,

            "learning-card"

        );

        const subject = subjects.find(

            item => item.id === lesson.category

        );

        card.append(

            el(

                "div",

                subject?.icon || "📚",

                "card-icon " +

                (subject?.color || "green")

            ),

            el(

                "span",

                "LESSON " +

                String(index + 1).padStart(2, "0"),

                "card-label"

            ),

            el("h3", lesson.title || "Lesson"),

            el("p", lesson.topic || ""),

            createButton(

                "Open Lesson →",

                () => openLesson(lesson)

            )

        );

        container.appendChild(card);

    });

}


// ==========================================
// OPEN LESSON
// ==========================================

function openLesson(lesson) {

    if (!currentUser || $("academyApp").hidden) {

        return;

    }

    document.getElementById(
        "academyLessonDialog"
    )?.remove();

    const dialog = document.createElement("dialog");

    dialog.id = "academyLessonDialog";

    dialog.appendChild(

        el("h1", lesson.title || "Lesson")

    );

    dialog.appendChild(

        el(

            "span",

            lesson.topic || "",

            "status-tag"

        )

    );

    if (lesson.objectives) {

        dialog.append(

            el("h3", "Learning Objectives"),

            el("p", lesson.objectives)

        );

    }

    dialog.appendChild(

        document.createElement("hr")

    );

    const content = el(

        "div",

        lesson.content || ""

    );

    content.style.whiteSpace = "pre-wrap";

    content.style.lineHeight = "1.9";

    content.style.overflowWrap = "anywhere";

    dialog.appendChild(content);

    if (lesson.resourceUrl) {

        try {

            const url = new URL(
                lesson.resourceUrl
            );

            if (url.protocol === "https:") {

                const link = el(

                    "a",

                    "Open Additional Resource ↗",

                    "primary"

                );

                link.href = url.href;

                link.target = "_blank";

                link.rel = "noopener noreferrer";

                link.style.marginTop = "20px";

                dialog.appendChild(link);

            }

        } catch {

            console.warn("Invalid resource URL");

        }

    }

    const actions = el(

        "div",

        undefined,

        "dialog-actions"

    );

    actions.appendChild(

        createButton(

            "Close Lesson",

            () => dialog.close()

        )

    );

    dialog.appendChild(actions);

    dialog.addEventListener(

        "close",

        () => dialog.remove(),

        { once: true }

    );

    document.body.appendChild(dialog);

    dialog.showModal();

}


// ==========================================
// TEST TOPIC FILTER
// ==========================================

function renderTestTopics() {

    const select = $("testTopic");

    select.replaceChildren(

        new Option("Bütün mövzular", "all")

    );

    const topics = [

        ...new Set(

            lessons

                .map(item => item.topic)

                .filter(Boolean)

        )

    ].sort();

    topics.forEach(topic => {

        select.add(

            new Option(topic, topic)

        );

    });

}
