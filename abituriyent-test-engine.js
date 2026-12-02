
import { auth, db } from "./firebase-config.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    query,
    where,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    examCollections,
    getTopicPath
} from "./abituriyent-topics.js";

const $ = id => document.getElementById(id);

const TEACHER_UID = "KeJvbOCSSMf3XuzNh2gs4uNnGUR2";

let tests = [];
let currentUser = null;
let teacherPreview = false;
let session = null;
let timer = null;
let accessVersion = 0;

// ========================================
// STYLES
// ========================================

const style = document.createElement("style");

style.textContent = `

.ate-unit {
    background:white;
    border:1px solid #e1e7ef;
    border-radius:16px;
    margin:15px 0;
    overflow:hidden;
}

.ate-unit summary {
    cursor:pointer;
    padding:20px;
    font-weight:700;
    color:#205e51;
    background:#eaf4ef;
}

.ate-subtopic {
    padding:18px;
    border-top:1px solid #e1e7ef;
}

.ate-test {
    padding:18px;
    background:#f7f9fc;
    border:1px solid #e1e7ef;
    border-radius:12px;
    margin:12px 0;
}

.ate-test h3 {
    margin:0 0 10px;
}

.ate-muted {
    color:#748297;
    font-size:13px;
    line-height:1.7;
}

#ateDialog {
    width:min(950px,96vw);
    max-height:92vh;
    padding:0;
    border:0;
    border-radius:20px;
    overflow:auto;
    background:#f5f7fa;
}

#ateDialog::backdrop {
    background:#142e3688;
}

.ate-header {
    background:linear-gradient(120deg,#15483f,#20796c);
    padding:24px;
    color:white;
}

.ate-header h2 {
    color:white;
    margin:0 0 10px;
}

.ate-header p {
    color:#d5eee7;
}

.ate-body {
    padding:25px;
}

.ate-row {
    display:flex;
    align-items:center;
    flex-wrap:wrap;
    gap:12px;
}

.ate-question {
    background:white;
    border-radius:15px;
    border:1px solid #dfe7ed;
    padding:24px;
    margin:15px 0;
}

.ate-question h3 {
    white-space:pre-wrap;
    overflow-wrap:anywhere;
    line-height:1.7;
}

.ate-option {
    display:flex;
    align-items:center;
    gap:15px;
    width:100%;
    text-align:left;
    background:white;
    color:#203044;
    border:2px solid #e1e7ef;
    padding:15px;
    margin:12px 0;
    border-radius:10px;
    cursor:pointer;
    font:inherit;
    overflow-wrap:anywhere;
}

.ate-option.selected {
    background:#e0f3ea;
    border-color:#20796c;
}

.ate-letter {
    display:grid;
    place-items:center;
    width:34px;
    height:34px;
    flex-shrink:0;
    background:#edf1f6;
    border-radius:8px;
    font-weight:700;
}

.ate-option.selected .ate-letter {
    background:#20796c;
    color:white;
}

.ate-numbers {
    display:flex;
    flex-wrap:wrap;
    gap:7px;
    margin:20px 0;
}

.ate-number {
    width:38px;
    height:38px;
    background:white;
    border:1px solid #dce0ec;
    border-radius:8px;
    cursor:pointer;
}

.ate-number.answered {
    background:#d8f2e5;
    color:#20796c;
}

.ate-number.current {
    border:2px solid #20796c;
    font-weight:700;
}

.ate-button {
    padding:12px 17px;
    background:#20796c;
    border:0;
    color:white;
    border-radius:9px;
    cursor:pointer;
    font-weight:600;
}

.ate-secondary {
    background:#e4eeea;
    color:#205e51;
}

.ate-button:disabled {
    opacity:.5;
    cursor:not-allowed;
}

.ate-timer {
    font-size:22px;
    font-weight:700;
    padding:8px 15px;
    border-radius:10px;
    background:#ffffff22;
}

.ate-progress {
    height:8px;
    background:#dce5e1;
    border-radius:20px;
    overflow:hidden;
    margin:15px 0;
}

.ate-progress div {
    height:100%;
    background:#20796c;
}

.ate-success {
    padding:35px;
    background:white;
    border-radius:15px;
    text-align:center;
}

.ate-error {
    padding:15px;
    background:#fce5e5;
    color:#a42535;
    border-radius:10px;
    margin:10px 0;
}

@media(max-width:600px) {
    .ate-body {
        padding:13px;
    }

    .ate-question {
        padding:15px;
    }

    .ate-header {
        padding:18px;
    }
}

`;

document.head.appendChild(style);

// ========================================
// DOM HELPERS
// ========================================

function node(tag,text,className) {

    const item = document.createElement(tag);

    if(text !== undefined) {
        item.textContent = String(text);
    }

    if(className) {
        item.className = className;
    }

    return item;

}

function button(text,handler,secondary=false) {

    const item = node(
        "button",
        text,
        secondary
            ? "ate-button ate-secondary"
            : "ate-button"
    );

    item.type = "button";

    item.onclick = handler;

    return item;

}

// ========================================
// CHECK ACCOUNT ACCESS
// ========================================

onAuthStateChanged(auth,async user=>{

    const version = ++accessVersion;

    currentUser = null;
    teacherPreview = false;
    tests = [];

    clearInterval(timer);

    $("ateDialog")?.remove();

    session = null;

    if(!user) return;

    try {

        await user.reload();

        await user.getIdToken(true);

        const snapshot = await getDoc(
            doc(db,"users",user.uid)
        );

        if(
            version !== accessVersion ||
            auth.currentUser?.uid !== user.uid ||
            !snapshot.exists()
        ) return;

        const profile = snapshot.data();

        teacherPreview =

            user.uid === TEACHER_UID &&

            profile.role === "teacher" &&

            profile.status === "active";

        const studentAllowed =

            profile.role === "student" &&

            profile.status === "active" &&

            profile.programme === "abituriyent" &&

            user.emailVerified;

        if(!teacherPreview && !studentAllowed) {
            return;
        }

        currentUser = user;

        installTestPanels();

        await loadTests();

    } catch(error) {

        console.error("Abituriyent Test Engine:",error);

    }

});

// ========================================
// INSTALL TEST PANELS
// ========================================

function installTestPanels() {

    [
        ["collection1","ateCollection1"],
        ["collection2","ateCollection2"],
        ["tests","ateAllTests"]

    ].forEach(([pageId,panelId])=>{

        const page = $(pageId);

        if(!page || $(panelId)) return;

        const panel = node("div");

        panel.id = panelId;

        const row = node("div",undefined,"ate-row");

        row.appendChild(

            button("↻ Refresh Tests",loadTests,true)

        );

        panel.appendChild(row);

        const content = node("div");

        content.id = panelId + "Content";

        panel.appendChild(content);

        page.appendChild(panel);

    });

}

// ========================================
// LOAD PUBLISHED TESTS
// ========================================

async function loadTests() {

    if(!currentUser) return;

    const version = accessVersion;

    try {

        const snapshot = await getDocs(

            query(

                collection(db,"abituriyentTests"),

                where("published","==",true)

            )

        );

        if(
            version !== accessVersion ||
            !currentUser ||
            auth.currentUser?.uid !== currentUser.uid
        ) return;

        tests = snapshot.docs.map(item=>({

            ...item.data(),

            id:item.id

        }));

        tests.sort((a,b)=>

            String(a.title || "").localeCompare(
                String(b.title || "")
            )

        );

        renderCollection(
            "collection1",
            "ateCollection1Content"
        );

        renderCollection(
            "collection2",
            "ateCollection2Content"
        );

        renderAllTests();

    } catch(error) {

        console.error(error);

        [
            "ateCollection1Content",
            "ateCollection2Content",
            "ateAllTestsContent"

        ].forEach(id=>{

            const target = $(id);

            if(target) {

                target.replaceChildren(

                    node(
                        "p",
                        error.message,
                        "ate-error"
                    )

                );

            }

        });

    }

}

// ========================================
// RENDER COLLECTIONS BY TOPIC
// ========================================

function renderCollection(collectionId,targetId) {

    const target = $(targetId);

    if(!target) return;

    target.replaceChildren();

    const examCollection = examCollections.find(

        item=>item.id === collectionId

    );

    if(!examCollection) return;

    target.appendChild(

        node("h2","Topic Test Bank")

    );

    examCollection.topics.forEach((topic,index)=>{

        const unit = node(
            "details",
            undefined,
            "ate-unit"
        );

        const matchingTests = tests.filter(

            test=>

                test.collectionId === collectionId &&

                test.topicId === topic.id

        );

        unit.appendChild(

            node(

                "summary",

                String(index+1).padStart(2,"0") +

                ". " + topic.title +

                " · " + matchingTests.length + " tests"

            )

        );

        topic.subtopics.forEach(subtopic=>{

            const section = node(
                "div",
                undefined,
                "ate-subtopic"
            );

            section.append(

                node("h3",subtopic.title),

                node(
                    "p",
                    subtopic.titleAZ || "",
                    "ate-muted"
                )

            );

            const available = matchingTests.filter(

                test=>test.subtopicId === subtopic.id

            );

            if(!available.length) {

                section.appendChild(

                    node(

                        "p",

                        "Hələ test əlavə edilməyib.",

                        "ate-muted"

                    )

                );

            } else {

                available.forEach(test=>{

                    section.appendChild(

                        createTestCard(test)

                    );

                });

            }

            unit.appendChild(section);

        });

        target.appendChild(unit);

    });

}

// ========================================
// ALL TESTS
// ========================================

function renderAllTests() {

    const target = $("ateAllTestsContent");

    if(!target) return;

    target.replaceChildren();

    target.appendChild(

        node("h2","Available Topic Tests")

    );

    const filter = document.createElement("select");

    filter.add(

        new Option("All Topics","all")

    );

    const topics = [

        ...new Set(tests.map(test=>test.topicId))

    ];

    topics.forEach(topic=>{

        const label = examCollections

            .flatMap(item=>item.topics)

            .find(item=>item.id === topic);

        filter.add(

            new Option(label?.title || topic,topic)

        );

    });

    target.appendChild(filter);

    const list = node("div");

    target.appendChild(list);

    function render() {

        list.replaceChildren();

        const available = tests.filter(test=>

            filter.value === "all" ||

            test.topicId === filter.value

        );

        if(!available.length) {

            list.appendChild(

                node("p","Hələ test yoxdur.")

            );

            return;

        }

        available.forEach(test=>{

            list.appendChild(createTestCard(test));

        });

    }

    filter.onchange = render;

    render();

}

// ========================================
// TEST CARD
// ========================================

function createTestCard(test) {

    const card = node(
        "article",
        undefined,
        "ate-test"
    );

    card.append(

        node("h3",test.title),

        node(

            "p",

            test.topicPath ||

            getTopicPath(

                test.collectionId,

                test.topicId,

                test.subtopicId

            ),

            "ate-muted"

        ),

        node(

            "p",

            (test.questions?.length || 0) +

            " questions · " +

            (test.difficulty || "medium") +

            " · " +

            (test.mode || "assessment")

        )

    );

    if(test.mode === "timed") {

        card.appendChild(

            node(

                "p",

                "⏱ " + test.minutes + " minutes",

                "ate-muted"

            )

        );

    }

    card.appendChild(

        button(

            teacherPreview

                ? "Preview Test →"

                : "Start Test →",

            ()=>startTest(test.id)

        )

    );

    return card;

}

// ========================================
// START TEST
// ========================================

async function startTest(testId) {

    if(!currentUser || session) return;

    try {

        const snapshot = await getDoc(

            doc(db,"abituriyentTests",testId)

        );

        if(!snapshot.exists()) {

            throw new Error("Test not found.");

        }

        const test = {

            ...snapshot.data(),

            id:snapshot.id

        };

        if(!test.published) {

            throw new Error("Test is not published.");

        }

        if(

            !Array.isArray(test.questions) ||

            !test.questions.length

        ) {

            throw new Error("Test has no questions.");

        }

        if(test.mode === "timed") {

            if(!confirm(

                "Vaxtlı test başlayacaq. Davam edirsiniz?"

            )) return;

        }

        session = {

            test,

            index:0,

            answers:Array(test.questions.length)
                .fill(null),

            submitting:false,

            expired:false,

            deadline:test.mode === "timed"

                ? Date.now() +

                  Math.max(
                    1,
                    Math.min(180,Number(test.minutes)||30)
                  ) * 60000

                : null

        };

        createDialog();

        renderQuestion();

        if(session.deadline) {

            updateTimer();

            timer = setInterval(updateTimer,1000);

        }

    } catch(error) {

        alert(error.message);

    }

}

// ========================================
// TEST WINDOW
// ========================================

function createDialog() {

    $("ateDialog")?.remove();

    const dialog = document.createElement("dialog");

    dialog.id = "ateDialog";

    const header = node(
        "div",
        undefined,
        "ate-header"
    );

    header.append(

        node("h2",session.test.title),

        node(

            "p",

            session.test.instructions ||

            "Choose the correct variant."

        )

    );

    const toolbar = node(
        "div",
        undefined,
        "ate-row"
    );

    const clock = node(
        "span",
        "",
        "ate-timer"
    );

    clock.id = "ateTimer";

    clock.hidden = !session.deadline;

    toolbar.append(

        clock,

        button("Exit Test",closeTest,true)

    );

    header.appendChild(toolbar);

    const body = node(
        "div",
        undefined,
        "ate-body"
    );

    body.id = "ateBody";

    dialog.append(header,body);

    dialog.addEventListener("cancel",event=>{

        event.preventDefault();

        closeTest();

    });

    document.body.appendChild(dialog);

    dialog.showModal();

}

// ========================================
// RENDER QUESTIONS
// ========================================

function renderQuestion() {

    if(!session) return;

    const body = $("ateBody");

    body.replaceChildren();

    const total = session.test.questions.length;

    const answered = session.answers.filter(

        answer=>answer !== null

    ).length;

    body.appendChild(

        node(

            "p",

            `Question ${session.index+1} / ${total} · ${answered} answered`,

            "ate-muted"

        )

    );

    const progress = node(
        "div",
        undefined,
        "ate-progress"
    );

    const fill = node("div");

    fill.style.width =

        answered / total * 100 + "%";

    progress.appendChild(fill);

    body.appendChild(progress);

    const numbers = node(
        "div",
        undefined,
        "ate-numbers"
    );

    session.test.questions.forEach((_,index)=>{

        const item = node(

            "button",

            index+1,

            "ate-number"

        );

        item.type = "button";

        item.classList.toggle(

            "answered",

            session.answers[index] !== null

        );

        item.classList.toggle(

            "current",

            index === session.index

        );

        item.onclick = ()=>{

            if(session.submitting) return;

            session.index = index;

            renderQuestion();

        };

        numbers.appendChild(item);

    });

    body.appendChild(numbers);

    const question =

        session.test.questions[session.index];

    const card = node(
        "div",
        undefined,
        "ate-question"
    );

    card.appendChild(

        node("h3",question.question)

    );

    question.options.forEach((option,index)=>{

        const item = node(

            "button",

            undefined,

            "ate-option"

        );

        item.type = "button";

        item.append(

            node(

                "span",

                String.fromCharCode(65+index),

                "ate-letter"

            ),

            node("span",option)

        );

        item.classList.toggle(

            "selected",

            session.answers[session.index] === index

        );

        item.disabled =

            session.submitting || session.expired;

        item.onclick = ()=>{

            if(
                session.submitting ||
                session.expired
            ) return;

            session.answers[session.index] = index;

            renderQuestion();

        };

        card.appendChild(item);

    });

    body.appendChild(card);

    const actions = node(
        "div",
        undefined,
        "ate-row"
    );

    const previous = button(

        "← Previous",

        ()=>{

            session.index--;

            renderQuestion();

        },

        true

    );

    previous.disabled =

        session.index === 0 ||

        session.submitting;

    const next = button(

        "Next →",

        ()=>{

            session.index++;

            renderQuestion();

        }

    );

    next.disabled =

        session.index === total-1 ||

        session.submitting;

    const submit = button(

        "Submit Test",

        ()=>submitTest(false)

    );

    submit.disabled = session.submitting;

    actions.append(previous,next,submit);

    body.appendChild(actions);

}

// ========================================
// TIMER
// ========================================

function updateTimer() {

    if(!session?.deadline) return;

    const seconds = Math.max(

        0,

        Math.ceil(

            (session.deadline-Date.now())/1000

        )

    );

    const minutes = Math.floor(seconds/60);

    const remaining = seconds%60;

    if($("ateTimer")) {

        $("ateTimer").textContent =

            String(minutes).padStart(2,"0") +

            ":" +

            String(remaining).padStart(2,"0");

    }

    if(seconds === 0) {

        clearInterval(timer);

        session.expired = true;

        renderQuestion();

        submitTest(true);

    }

}

// ========================================
// SUBMIT TEST
// ========================================

async function submitTest(automatic=false) {

    if(!session || session.submitting) return;

    const unanswered = session.answers.filter(

        value=>value === null

    ).length;

    if(!automatic) {

        const text = unanswered

            ? unanswered +

              " unanswered questions. Submit anyway?"

            : "Submit your answers?";

        if(!confirm(text)) return;

    }

    session.submitting = true;

    renderQuestion();

    try {

        if(!teacherPreview) {

            const user = auth.currentUser;

            if(

                !user ||

                user.uid !== currentUser?.uid

            ) {

                throw new Error(
                    "Please sign in again."
                );

            }

            const answers = {};

            session.answers.forEach((answer,index)=>{

                answers[String(index)] =

                    answer === null

                        ? -1

                        : answer;

            });

            await addDoc(

                collection(

                    db,

                    "abituriyentSubmissions"

                ),

                {

                    studentId:user.uid,

                    activityId:session.test.id,

                    answers,

                    submittedAt:serverTimestamp()

                }

            );

        }

        clearInterval(timer);

        const body = $("ateBody");

        body.replaceChildren();

        const result = node(

            "div",

            undefined,

            "ate-success"

        );

        result.append(

            node("h1","✓"),

            node(

                "h2",

                teacherPreview

                    ? "Preview Completed"

                    : "Test Submitted Successfully"

            ),

            node(

                "p",

                teacherPreview

                    ? "Teacher preview is not recorded as a student result."

                    : "Cavablarınız saxlanıldı. Qiymətləndirmə nəticəsi müəllim tərəfindən təsdiqləndikdən sonra göstəriləcək."

            ),

            node(

                "p",

                (session.answers.length-unanswered) +

                "/" +

                session.answers.length +

                " questions answered"

            )

        );

        result.appendChild(

            button(

                "Return to Test Bank",

                ()=>{

                    session = null;

                    $("ateDialog")?.remove();

                }

            )

        );

        session = null;

        body.appendChild(result);

    } catch(error) {

        session.submitting = false;

        renderQuestion();

        $("ateBody").prepend(

            node(

                "p",

                "Unable to submit: " + error.message,

                "ate-error"

            )

        );

    }

}

// ========================================
// EXIT TEST
// ========================================

function closeTest() {

    if(session?.submitting) return;

    if(session && !confirm(

        "Testi bağlamaq istəyirsiniz? Göndərilməmiş cavablar silinəcək."

    )) return;

    clearInterval(timer);

    session = null;

    $("ateDialog")?.remove();

}
