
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
    updateDoc,
    query,
    where,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";


const TEACHER_UID =
    "KeJvbOCSSMf3XuzNh2gs4uNnGUR2";

let teacherAllowed = false;

let accessVersion = 0;

let managerDialog = null;

const $ = id => document.getElementById(id);


// ==========================================
// STYLES
// ==========================================

const style = document.createElement("style");

style.textContent = `

#abituriyentManagerLink {

    background:#20796c;
    color:white;
    border:0;
    border-radius:10px;
    padding:13px 17px;
    cursor:pointer;
    font-weight:600;
    margin:6px;

}

#abituriyentManagerDialog {

    width:min(1100px,95vw);
    max-height:90vh;
    border:0;
    border-radius:22px;
    padding:0;
    overflow:auto;
    color:#203044;
    background:#f4f7fa;
    font-family:"Segoe UI",Arial,sans-serif;

}

#abituriyentManagerDialog::backdrop {

    background:#142e3688;

}

.abm-header {

    background:linear-gradient(120deg,#163c38,#20796c);
    color:white;
    padding:30px;

}

.abm-header h2 {

    color:white;
    margin:0 0 10px;

}

.abm-header p {

    color:#d5eee7;
    margin:0;

}

.abm-body {

    padding:25px;

}

.abm-tabs {

    display:flex;
    flex-wrap:wrap;
    gap:9px;
    margin-bottom:25px;

}

.abm-tab {

    background:#e4edea;
    color:#245c51;
    border:0;
    border-radius:9px;
    padding:12px 16px;
    cursor:pointer;
    font-weight:600;

}

.abm-tab.active {

    background:#20796c;
    color:white;

}

.abm-grid {

    display:grid;
    grid-template-columns:
        repeat(auto-fit,minmax(min(100%,220px),1fr));
    gap:17px;

}

.abm-card {

    background:white;
    border:1px solid #e1e7ef;
    border-radius:16px;
    padding:23px;
    min-width:0;
    overflow-wrap:anywhere;

}

.abm-icon {

    font-size:33px;
    margin-bottom:14px;

}

.abm-card h3 {

    color:#203044;
    margin:10px 0;

}

.abm-card p {

    color:#748297;
    font-size:14px;
    line-height:1.7;

}

.abm-button {

    padding:11px 17px;
    border:0;
    border-radius:9px;
    background:#20796c;
    color:white;
    cursor:pointer;
    font-weight:600;
    font-size:14px;

}

.abm-button:disabled {

    opacity:.5;
    cursor:not-allowed;

}

.abm-secondary {

    background:#e5efeb;
    color:#205e51;

}

.abm-close {

    background:white;
    color:#20695e;

}

.abm-row {

    display:flex;
    align-items:center;
    flex-wrap:wrap;
    gap:12px;
    margin:12px 0;

}

.abm-student {

    background:white;
    border:1px solid #dfe7ed;
    padding:20px;
    border-radius:13px;
    margin:12px 0;

}

.abm-student strong {

    font-size:16px;
    color:#203044;

}

.abm-student small {

    color:#748297;
    display:block;
    overflow-wrap:anywhere;

}

.abm-status {

    display:inline-block;
    padding:5px 11px;
    background:#e2f3e9;
    color:#246c58;
    border-radius:20px;
    font-size:12px;

}

#abituriyentManagerDialog input,
#abituriyentManagerDialog select,
#abituriyentManagerDialog textarea {

    width:100%;
    box-sizing:border-box;
    padding:12px;
    background:white;
    color:#203044;
    border:1px solid #d6dfe8;
    border-radius:9px;
    margin:7px 0 17px;
    font:inherit;

}

#abituriyentManagerDialog input[type=checkbox] {

    width:auto;
    margin-right:9px;

}

#abituriyentManagerDialog label {

    display:block;
    font-size:14px;
    font-weight:600;

}

#abituriyentManagerDialog textarea {

    min-height:180px;
    resize:vertical;

}

.abm-message {

    background:#e9f2ef;
    padding:14px;
    border-radius:9px;
    color:#205e51;
    margin:15px 0;
    white-space:pre-wrap;

}

.abm-note {

    color:#748297;
    font-size:13px;
    line-height:1.7;

}

.abm-preview {

    white-space:pre-wrap;
    line-height:1.9;
    overflow-wrap:anywhere;

}

#abituriyentManagerDialog [hidden] {

    display:none!important;

}

@media(max-width:650px) {

    .abm-body {

        padding:15px;

    }

    .abm-header {

        padding:22px;

    }

    .abm-grid {

        grid-template-columns:1fr;

    }

}

`;

document.head.appendChild(style);


// ==========================================
// SAFE DOM HELPERS
// ==========================================

function element(tag, text, className) {

    const el = document.createElement(tag);

    if (text !== undefined) {

        el.textContent = String(text);

    }

    if (className) {

        el.className = className;

    }

    return el;

}

function button(text, handler, secondary = false) {

    const el = element(

        "button",

        text,

        secondary
            ? "abm-button abm-secondary"
            : "abm-button"

    );

    el.type = "button";

    el.onclick = handler;

    return el;

}


// ==========================================
// TEACHER VERIFICATION
// ==========================================

async function verifyTeacher() {

    const user = auth.currentUser;

    if (!user || user.uid !== TEACHER_UID) {

        throw new Error("Teacher access required.");

    }

    const snapshot = await getDoc(

        doc(db, "users", user.uid)

    );

    if (

        auth.currentUser?.uid !== user.uid ||

        !snapshot.exists() ||

        snapshot.data().role !== "teacher" ||

        snapshot.data().status !== "active"

    ) {

        throw new Error("Teacher access denied.");

    }

    return user;

}


onAuthStateChanged(auth, async user => {

    const version = ++accessVersion;

    teacherAllowed = false;

    $("abituriyentManagerLink")?.remove();

    if (managerDialog?.open) {

        managerDialog.close();

    }

    managerDialog?.remove();

    managerDialog = null;

    if (!user || user.uid !== TEACHER_UID) {

        return;

    }

    try {

        await verifyTeacher();

        if (version !== accessVersion) return;

        teacherAllowed = true;

        installManagerButton();

    } catch (error) {

        console.error(

            "Abituriyent Manager:", error

        );

    }

});


// ==========================================
// ADD BUTTON TO TEACHER PANEL
// ==========================================

function installManagerButton() {

    if (

        !teacherAllowed ||

        $("abituriyentManagerLink")

    ) return;

    const managerButton = button(

        "🎓 Abituriyent Academy",

        openManager

    );

    managerButton.id = "abituriyentManagerLink";

    const speakingButton =

        $("speakingTaskManagerLink") ||

        $("teacherSpeakingLink");

    if (speakingButton) {

        speakingButton.after(managerButton);

        return;

    }

    const signOutButton = [

        ...document.querySelectorAll("button,a")

    ].find(el =>

        /sign\s*out|log\s*out/i.test(

            el.textContent.trim()

        )

    );

    if (signOutButton) {

        signOutButton.before(managerButton);

    } else {

        const header =

            document.querySelector("header") ||

            document.querySelector("main") ||

            document.body;

        header.prepend(managerButton);

    }

}


// ==========================================
// MAIN MANAGEMENT WINDOW
// ==========================================

async function openManager() {

    if (!teacherAllowed) return;

    try {

        await verifyTeacher();

    } catch (error) {

        alert(error.message);

        return;

    }

    if (!managerDialog) {

        managerDialog = document.createElement(
            "dialog"
        );

        managerDialog.id =
            "abituriyentManagerDialog";

        managerDialog.innerHTML = `

            <div class="abm-header">

                <div class="abm-row"
                     style="justify-content:space-between">

                    <div>

                        <h2>
                            🎓 Abituriyent Academy
                        </h2>

                        <p>
                            DİM English Preparation
                            — Teacher Management
                        </p>

                    </div>

                    <button id="abmClose"
                            class="abm-button abm-close">

                        Close ✕

                    </button>

                </div>

            </div>

            <div class="abm-body">

                <div class="abm-tabs">

                    <button class="abm-tab"
                            data-tab="dashboard">

                        Dashboard

                    </button>

                    <button class="abm-tab"
                            data-tab="students">

                        Manage Students

                    </button>

                    <button class="abm-tab"
                            data-tab="lessons">

                        Manage Lessons

                    </button>

                    <button class="abm-tab"
                            data-tab="tests">

                        Tests

                    </button>

                    <button class="abm-tab"
                            data-tab="mock">

                        Mock Exams

                    </button>

                    <button class="abm-tab"
                            data-tab="results">

                        Results

                    </button>

                </div>

                <div id="abmContent"></div>

            </div>

        `;

        document.body.appendChild(managerDialog);

        $("abmClose").onclick = () => {

            managerDialog.close();

        };

        managerDialog.querySelectorAll("[data-tab]")

            .forEach(tab => {

                tab.onclick = () => {

                    openTab(tab.dataset.tab);

                };

            });

    }

    if (!managerDialog.open) {

        managerDialog.showModal();

    }

    openTab("dashboard");

}


// ==========================================
// TAB NAVIGATION
// ==========================================

let tabVersion = 0;

async function openTab(tab) {

    const version = ++tabVersion;

    if (!teacherAllowed || !$("abmContent")) {

        return;

    }

    managerDialog.querySelectorAll("[data-tab]")

        .forEach(item => {

            item.classList.toggle(

                "active",

                item.dataset.tab === tab

            );

        });

    const content = $("abmContent");

    content.replaceChildren();

    try {

        if (tab === "dashboard") {

            renderDashboard(content);

        } else if (tab === "students") {

            await renderStudents(content,version);

        } else if (tab === "lessons") {

            await renderLessons(content,version);

        } else if (tab === "tests") {

            renderPending(

                content,

                "Topic Test Builder",

                "Mövzu testləri və gizli cavab açarları növbəti mərhələdə əlavə ediləcək."

            );

        } else if (tab === "mock") {

            renderPending(

                content,

                "Mock Examination Centre",

                "Vaxtlı sınaqlar və imtahan qiymətləndirməsi ayrıca hazırlanacaq."

            );

        } else if (tab === "results") {

            await renderResults(content,version);

        }

    } catch (error) {

        if (

            version === tabVersion &&

            teacherAllowed &&

            content.isConnected

        ) {

            content.replaceChildren(

                element(

                    "p",

                    error.message,

                    "abm-message"

                )

            );

        }

    }

}


// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard(content) {

    content.appendChild(

        element(

            "h2",

            "Abituriyent Management Centre"

        )

    );

    const grid = element(

        "div",

        undefined,

        "abm-grid"

    );

    const cards = [

        [
            "👥",
            "Manage Students",
            "Tələbələri IELTS/EAP və ya Abituriyent proqramına təyin et.",
            "students"
        ],

        [
            "📘",
            "Grammar",
            "Qaydalar, nümunələr və izahlar əlavə et.",
            "grammar"
        ],

        [
            "📖",
            "Reading",
            "Oxu mətnləri və izahlı materiallar əlavə et.",
            "reading"
        ],

        [
            "🎧",
            "Listening",
            "Dinləmə materialları və transkriptlər əlavə et.",
            "listening"
        ],

        [
            "🔤",
            "Vocabulary",
            "Sözlər, sinonimlər və collocations əlavə et.",
            "vocabulary"
        ],

        [
            "✍️",
            "Writing",
            "Tərcümə və yazı tapşırıqları əlavə et.",
            "writing"
        ],

        [
            "📝",
            "Topic Tests",
            "Mövzu testlərini idarə et.",
            "tests"
        ],

        [
            "⏱",
            "Mock Exams",
            "Sınaq imtahanlarını idarə et.",
            "mock"
        ],

        [
            "📊",
            "Student Results",
            "Abituriyentlərin nəticələrini izlə.",
            "results"
        ]

    ];

    cards.forEach(item => {

        const card = element(

            "article",

            undefined,

            "abm-card"

        );

        card.append(

            element("div",item[0],"abm-icon"),

            element("h3",item[1]),

            element("p",item[2])

        );

        card.appendChild(

            button("Open →",async () => {

                if (

                    [
                        "grammar",
                        "reading",
                        "listening",
                        "vocabulary",
                        "writing"

                    ].includes(item[3])

                ) {

                    await openTab("lessons");

                    if ($("abmLessonCategory")) {

                        $("abmLessonCategory").value =
                            item[3];

                    }

                } else {

                    openTab(item[3]);

                }

            })

        );

        grid.appendChild(card);

    });

    content.appendChild(grid);

    const preview = element(

        "a",

        "Open Abituriyent Student Preview →",

        "abm-button"

    );

    preview.href = "./abituriyent.html";

    preview.target = "_blank";

    preview.rel = "noopener";

    preview.style.display = "inline-block";

    preview.style.marginTop = "20px";

    preview.style.textDecoration = "none";

    content.appendChild(preview);

}


// ==========================================
// MANAGE STUDENTS
// ==========================================

async function renderStudents(content,version) {

    content.append(

        element("h2","Manage Student Programmes"),

        element(

            "p",

            "Hər tələbənin tədris proqramını seçin. Mövcud hesab və nəticələr silinmir.",

            "abm-note"

        ),

        element("p","Loading students...","abm-message")

    );

    await verifyTeacher();

    const snapshot = await getDocs(

        query(

            collection(db,"users"),

            where("role","==","student")

        )

    );

    if (

        version !== tabVersion ||

        !teacherAllowed ||

        !content.isConnected

    ) return;

    content.querySelector(".abm-message")?.remove();

    const students = snapshot.docs.map(item => ({

        uid:item.id,

        ...item.data()

    }));

    students.sort((a,b) =>

        String(a.fullName || a.name || a.email || "")

        .localeCompare(

            String(b.fullName || b.name || b.email || "")

        )

    );

    const count = element(

        "p",

        `Total students: ${students.length}`

    );

    content.appendChild(count);

    if (!students.length) {

        content.appendChild(

            element("p","No students found.")

        );

        return;

    }

    students.forEach(student => {

        const card = element(

            "article",

            undefined,

            "abm-student"

        );

        const name =

            student.fullName ||

            student.name ||

            student.displayName ||

            student.email ||

            "Student";

        card.append(

            element("strong",name),

            element("small",student.email || ""),

            element(

                "p",

                "Account status: " +

                (student.status || "unknown")

            )

        );

        const label = element(

            "label",

            "Learning Programme"

        );

        const select = document.createElement("select");

        select.add(

            new Option(

                "IELTS & EAP",

                "ielts-eap"

            )

        );

        select.add(

            new Option(

                "Abituriyent Academy",

                "abituriyent"

            )

        );

        select.value =

            student.programme === "abituriyent"

                ? "abituriyent"

                : "ielts-eap";

        const message = element(

            "p",

            "",

            "abm-note"

        );

        let currentProgramme = select.value;

        const save = button(

            "Save Programme",

            async () => {

                const selectedProgramme = select.value;

                if (

                    selectedProgramme !== currentProgramme &&

                    !confirm(

                        "Change the learning programme for " + name + "?"

                    )

                ) return;

                save.disabled = true;

                select.disabled = true;

                message.textContent = "Saving...";

                try {

                    await verifyTeacher();

                    await updateDoc(

                        doc(db,"users",student.uid),

                        {

                            programme:selectedProgramme,

                            programmeUpdatedAt:
                                serverTimestamp()

                        }

                    );

                    currentProgramme = selectedProgramme;

                    message.textContent =

                        "✓ Programme saved: " +

                        (

                            selectedProgramme === "abituriyent"

                            ? "Abituriyent Academy"

                            : "IELTS & EAP"

                        );

                } catch (error) {

                    message.textContent =

                        "Unable to save: " +

                        error.message;

                } finally {

                    save.disabled = false;

                    select.disabled = false;

                }

            }

        );

        label.appendChild(select);

        card.append(label,save,message);

        content.appendChild(card);

    });

}


// ==========================================
// CREATE AND MANAGE LESSONS
// ==========================================

async function renderLessons(content,version) {

    content.innerHTML = `

        <h2>Create Abituriyent Lesson</h2>

        <p class="abm-note">

            Dərs materialını hazırlayın,
            sonra tələbələrə yayımlayın.
            Müəllif hüquqları ilə qorunan
            kitabların tam mətnini deyil,
            öz izahlarınızı və yeni məşqlərinizi əlavə edin.

        </p>

        <form id="abmLessonForm" class="abm-card">

            <label>

                Subject / Category

                <select id="abmLessonCategory">

                    <option value="grammar">Grammar</option>

                    <option value="reading">Reading</option>

                    <option value="listening">Listening</option>

                    <option value="vocabulary">Vocabulary</option>

                    <option value="writing">Writing</option>

                </select>

            </label>

            <label>

                Source / Collection

                <select id="abmLessonCollection">

                    <option value="collection1">

                        Test Toplusu I — 2026

                    </option>

                    <option value="collection2">

                        Test Toplusu II — 2025

                    </option>

                    <option value="additional">

                        Additional Material

                    </option>

                </select>

            </label>

            <label>

                Lesson Title

                <input id="abmLessonTitle"
                       maxlength="160"
                       placeholder="The Noun — Singular and Plural"
                       required>

            </label>

            <label>

                Topic

                <input id="abmLessonTopic"
                       maxlength="100"
                       placeholder="Noun"
                       required>

            </label>

            <label>

                Learning Objectives

                <textarea id="abmLessonObjectives"
                          maxlength="4000"
                          placeholder="Dərsin məqsədləri...">
                </textarea>

            </label>

            <label>

                Lesson Content / Grammar Rules

                <textarea id="abmLessonContent"
                          maxlength="100000"
                          style="min-height:350px"
                          placeholder="Qaydalar, izahlar, nümunələr, mətnlər və tapşırıqlar..."
                          required>
                </textarea>

            </label>

            <label>

                Resource URL (optional)

                <input id="abmResourceURL"
                       type="url"
                       maxlength="2000"
                       placeholder="https://...">

            </label>

            <label>

                <input id="abmPublished"
                       type="checkbox">

                Publish to Abituriyent students

            </label>

            <div class="abm-row">

                <button id="abmSaveLesson"
                        class="abm-button"
                        type="submit">

                    Save Lesson

                </button>

                <button id="abmResetLesson"
                        class="abm-button abm-secondary"
                        type="button">

                    New Lesson

                </button>

            </div>

            <p id="abmLessonMessage"
               class="abm-message"
               hidden>
            </p>

        </form>

        <h2 style="margin-top:30px">

            Existing Lessons

        </h2>

        <div id="abmExistingLessons"></div>

    `;

    let editingId = null;

    const form = $("abmLessonForm");

    const message = $("abmLessonMessage");

    const saveButton = $("abmSaveLesson");

    function showMessage(text) {

        message.hidden = false;

        message.textContent = text;

    }

    $("abmResetLesson").onclick = () => {

        editingId = null;

        form.reset();

        saveButton.textContent = "Save Lesson";

        message.hidden = true;

    };

    form.onsubmit = async event => {

        event.preventDefault();

        const title = $("abmLessonTitle")
            .value.trim();

        const topic = $("abmLessonTopic")
            .value.trim();

        const lessonContent = $("abmLessonContent")
            .value.trim();

        const resourceUrl = $("abmResourceURL")
            .value.trim();

        if (!title || !topic || !lessonContent) {

            showMessage(

                "Please complete the required fields."

            );

            return;

        }

        if (resourceUrl) {

            try {

                const url = new URL(resourceUrl);

                if (url.protocol !== "https:") {

                    throw new Error();

                }

            } catch {

                showMessage(

                    "Please use a valid HTTPS resource link."

                );

                return;

            }

        }

        const data = {

            programme:"abituriyent",

            category:$("abmLessonCategory").value,

            collection:$("abmLessonCollection").value,

            title,

            topic,

            objectives:

                $("abmLessonObjectives").value.trim(),

            content:lessonContent,

            resourceUrl,

            published:$("abmPublished").checked,

            updatedAt:serverTimestamp()

        };

        saveButton.disabled = true;

        showMessage("Saving lesson...");

        try {

            const teacher = await verifyTeacher();

            if (editingId) {

                await updateDoc(

                    doc(

                        db,

                        "abituriyentLessons",

                        editingId

                    ),

                    data

                );

            } else {

                await addDoc(

                    collection(db,"abituriyentLessons"),

                    {

                        ...data,

                        createdBy:teacher.uid,

                        createdAt:serverTimestamp()

                    }

                );

            }

            if (!form.isConnected) return;

            const published = data.published;

            editingId = null;

            form.reset();

            saveButton.textContent = "Save Lesson";

            showMessage(

                published

                ? "✓ Lesson saved and published."

                : "✓ Lesson saved as draft."

            );

            await loadExistingLessons();

        } catch (error) {

            showMessage(

                "Unable to save: " + error.message

            );

        } finally {

            saveButton.disabled = false;

        }

    };


    async function loadExistingLessons() {

        const list = $("abmExistingLessons");

        if (!list || version !== tabVersion) return;

        list.textContent = "Loading lessons...";

        await verifyTeacher();

        const snapshot = await getDocs(

            collection(db,"abituriyentLessons")

        );

        if (

            version !== tabVersion ||

            !list.isConnected ||

            !teacherAllowed

        ) return;

        list.replaceChildren();

        if (snapshot.empty) {

            list.appendChild(

                element(

                    "p",

                    "No lessons added yet.",

                    "abm-note"

                )

            );

            return;

        }

        snapshot.docs.forEach(item => {

            const lesson = item.data();

            const card = element(

                "article",

                undefined,

                "abm-student"

            );

            card.append(

                element("h3",lesson.title),

                element(

                    "p",

                    lesson.category +

                    " · " +

                    lesson.topic

                ),

                element(

                    "span",

                    lesson.published

                        ? "Published"

                        : "Draft",

                    "abm-status"

                )

            );

            const actions = element(

                "div",

                undefined,

                "abm-row"

            );

            actions.appendChild(

                button("Edit Lesson",() => {

                    editingId = item.id;

                    $("abmLessonTitle").value =

                        lesson.title || "";

                    $("abmLessonTopic").value =

                        lesson.topic || "";

                    $("abmLessonCategory").value =

                        lesson.category || "grammar";

                    $("abmLessonCollection").value =

                        lesson.collection || "additional";

                    $("abmLessonObjectives").value =

                        lesson.objectives || "";

                    $("abmLessonContent").value =

                        lesson.content || "";

                    $("abmResourceURL").value =

                        lesson.resourceUrl || "";

                    $("abmPublished").checked =

                        lesson.published === true;

                    saveButton.textContent =

                        "Update Lesson";

                    form.scrollIntoView({

                        behavior:"smooth"

                    });

                },true)

            );

            const publishButton = button(

                lesson.published

                    ? "Unpublish"

                    : "Publish",

                async () => {

                    publishButton.disabled = true;

                    try {

                        await verifyTeacher();

                        await updateDoc(

                            doc(

                                db,

                                "abituriyentLessons",

                                item.id

                            ),

                            {

                                published:!lesson.published,

                                updatedAt:serverTimestamp()

                            }

                        );

                        await loadExistingLessons();

                    } catch (error) {

                        alert(error.message);

                    } finally {

                        publishButton.disabled = false;

                    }

                }

            );

            actions.appendChild(publishButton);

            card.appendChild(actions);

            list.appendChild(card);

        });

    }

    await loadExistingLessons();

}


// ==========================================
// STUDENT RESULTS
// ==========================================

async function renderResults(content,version) {

    content.appendChild(

        element("h2","Abituriyent Student Results")

    );

    content.appendChild(

        element("p","Loading results...","abm-message")

    );

    await verifyTeacher();

    const snapshot = await getDocs(

        collection(db,"abituriyentResults")

    );

    if (

        version !== tabVersion ||

        !teacherAllowed ||

        !content.isConnected

    ) return;

    content.querySelector(".abm-message")?.remove();

    if (snapshot.empty) {

        content.appendChild(

            element(

                "p",

                "No assessed results yet.",

                "abm-note"

            )

        );

        return;

    }

    snapshot.docs.forEach(item => {

        const result = item.data();

        const card = element(

            "article",

            undefined,

            "abm-student"

        );

        card.append(

            element(

                "h3",

                result.title || "Assessment"

            ),

            element(

                "p",

                "Student: " +

                (

                    result.studentName ||

                    result.studentId ||

                    "Student"

                )

            ),

            element(

                "p",

                "Score: " +

                String(result.score ?? "Pending")

            )

        );

        if (result.feedback) {

            card.appendChild(

                element("p",result.feedback)

            );

        }

        content.appendChild(card);

    });

}


// ==========================================
// FUTURE MODULE PLACEHOLDERS
// ==========================================

function renderPending(content,title,description) {

    const card = element(

        "article",

        undefined,

        "abm-card"

    );

    card.append(

        element("h2",title),

        element("p",description),

        element(

            "span",

            "Coming Soon",

            "abm-status"

        )

    );

    content.appendChild(card);

}
