
import { auth, db } from "./firebase-config.js";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    serverTimestamp,
    query,
    where
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const TEACHER_UID =
    "KeJvbOCSSMf3XuzNh2gs4uNnGUR2";

const $ = id => document.getElementById(id);

let tasks = [];
let students = [];
let editingId = null;
let busy = false;

function escapeHTML(value = "") {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

}


// TEACHER ACCESS

async function checkTeacher() {

    const user = auth.currentUser;

    if (!user || user.uid !== TEACHER_UID) {

        throw new Error("Teacher access required.");

    }

    const snapshot = await getDoc(
        doc(db, "users", user.uid)
    );

    if (
        !snapshot.exists() ||
        snapshot.data().role !== "teacher" ||
        snapshot.data().status !== "active"
    ) {

        throw new Error("Teacher access denied.");

    }

    if (auth.currentUser?.uid !== user.uid) {

        throw new Error("Account changed.");

    }

}


// DESIGN

const style = document.createElement("style");

style.textContent = `

#speakingTaskDialog {
    width: min(1100px, 95vw);
    max-height: 92vh;
    border: 0;
    border-radius: 22px;
    padding: 28px;
    background: #f5f6fb;
    color: #24334c;
    font-family: Inter, Arial, sans-serif;
    box-shadow: 0 20px 80px #0004;
}

#speakingTaskDialog::backdrop {
    background: #17263fc9;
}

.stm-banner {
    background: linear-gradient(
        125deg,
        #17263f,
        #7052d5
    );
    color: white;
    padding: 28px;
    border-radius: 17px;
    margin-bottom: 20px;
}

.stm-banner h2 {
    color: white;
    margin: 0 0 10px;
}

.stm-banner p {
    color: #e2e5fa;
}

.stm-panel {
    background: white;
    border: 1px solid #e0e5ef;
    border-radius: 16px;
    padding: 24px;
    margin: 18px 0;
}

.stm-grid {
    display: grid;
    grid-template-columns:
        repeat(2,minmax(0,1fr));
    gap: 18px;
}

#speakingTaskDialog label {
    display: block;
    font-weight: 600;
    font-size: 13px;
    margin: 14px 0 8px;
}

#speakingTaskDialog input,
#speakingTaskDialog select,
#speakingTaskDialog textarea {
    width: 100%;
    box-sizing: border-box;
    padding: 13px;
    border: 1px solid #dce2ec;
    border-radius: 10px;
    color: #24334c;
    background: white;
    font: inherit;
}

#speakingTaskDialog textarea {
    min-height: 90px;
    resize: vertical;
}

.stm-btn {
    border: 0;
    border-radius: 10px;
    padding: 12px 18px;
    font-weight: 600;
    cursor: pointer;
    font-size: 13px;
}

.stm-btn:disabled {
    opacity: .5;
    cursor: default;
}

.stm-primary {
    background: #7052d5;
    color: white;
}

.stm-secondary {
    background: #edf0f8;
    color: #24334c;
}

.stm-danger {
    background: #fce4e6;
    color: #b33243;
}

.stm-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin: 15px 0;
}

.stm-task {
    border: 1px solid #e1e6ef;
    border-radius: 14px;
    padding: 20px;
    margin: 15px 0;
    background: #ffffff;
}

.stm-tag {
    display: inline-block;
    background: #eee9ff;
    color: #573bb5;
    border-radius: 8px;
    padding: 6px 12px;
    font-size: 12px;
    margin: 3px;
}

.stm-muted {
    font-size: 13px;
    color: #718096;
    line-height: 1.8;
}

.stm-status {
    padding: 15px;
    border-radius: 10px;
    margin: 12px 0;
    white-space: pre-wrap;
}

.stm-response {
    background: #f1f4fa;
    padding: 18px;
    margin: 15px 0;
    border-radius: 12px;
    line-height: 1.8;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
}

.stm-close {
    float: right;
    border: 0;
    background: #ffffff20;
    color: white;
    border-radius: 8px;
    padding: 10px 15px;
    cursor: pointer;
}

#speakingTaskDialog [hidden] {
    display: none !important;
}

@media(max-width:650px) {

    .stm-grid {
        grid-template-columns: 1fr;
    }

    #speakingTaskDialog {
        padding: 15px;
    }

    .stm-panel {
        padding: 15px;
    }

}

`;

document.head.appendChild(style);


// TEACHER MENU

function installMenu() {

    if ($("speakingTaskManagerLink")) return;

    const anchor = $("teacherSpeakingLink");

    const signOut = [...document.querySelectorAll(
        "button,a"
    )].find(element =>
        element.textContent.trim().includes("Sign Out")
    );

    if (!anchor && !signOut) return;

    const button = document.createElement("button");

    button.id = "speakingTaskManagerLink";

    button.type = "button";

    button.textContent = "🎤 Manage Speaking Tasks";

    button.style.cssText = `
        display: block;
        width: 100%;
        background: transparent;
        border: 0;
        color: white;
        padding: 17px 16px;
        text-align: left;
        font-size: 14px;
        border-radius: 10px;
        cursor: pointer;
    `;

    button.onmouseenter = () => {

        button.style.background = "#ffffff20";

    };

    button.onmouseleave = () => {

        button.style.background = "transparent";

    };

    button.onclick = () => {

        openManager().catch(error => {

            alert(error.message);

        });

    };

    if (anchor) {

        anchor.after(button);

    } else {

        signOut.before(button);

    }

}


// CREATE MANAGER

async function openManager() {

    await checkTeacher();

    if ($("speakingTaskDialog")) return;

    editingId = null;

    const dialog = document.createElement("dialog");

    dialog.id = "speakingTaskDialog";

    dialog.innerHTML = `

        <div class="stm-banner">

            <button id="stmClose"
                    class="stm-close">

                ✕ Close

            </button>

            <h2>🎙 Speaking Task Manager</h2>

            <p>
                Create personalised speaking assignments
                for your students.
            </p>

        </div>

        <div class="stm-panel">

            <h2 id="stmFormTitle">
                Create New Speaking Task
            </h2>

            <form id="stmForm">

                <div class="stm-grid">

                    <div>

                        <label>Speaking Type</label>

                        <select id="stmType">

                            <option>General English</option>

                            <option>IELTS Speaking Part 1</option>

                            <option>IELTS Speaking Part 2</option>

                            <option>IELTS Speaking Part 3</option>

                            <option>EAP Academic Speaking</option>

                            <option>Interview-Based Speaking</option>

                        </select>

                    </div>

                    <div>

                        <label>English Level</label>

                        <select id="stmLevel">

                            <option>A1</option>

                            <option>A2</option>

                            <option selected>B1</option>

                            <option>B2</option>

                            <option>C1</option>

                            <option>C2</option>

                        </select>

                    </div>

                </div>

                <label>Topic / Task Title</label>

                <input id="stmTitle"
                       maxlength="200"
                       required
                       placeholder="e.g. Education and Technology">

                <label>Speaking Question</label>

                <textarea id="stmQuestion"
                          maxlength="3000"
                          required
                          placeholder="Describe a person who has influenced your life.">
                </textarea>

                <label>
                    Additional Instructions / Cue Card
                </label>

                <textarea id="stmInstructions"
                          maxlength="3000"
                          placeholder="You should say: who the person is, how you met them, and why they influenced you...">
                </textarea>

                <label>
                    Azerbaijani Support (Optional)
                </label>

                <textarea id="stmAzerbaijani"
                          maxlength="3000"
                          placeholder="Həyatınıza təsir göstərmiş bir insan haqqında danışın.">
                </textarea>

                <div class="stm-grid">

                    <div>

                        <label>Preparation Time</label>

                        <select id="stmPreparation">

                            <option value="0">
                                No preparation
                            </option>

                            <option value="30">
                                30 seconds
                            </option>

                            <option value="60" selected>
                                1 minute
                            </option>

                            <option value="120">
                                2 minutes
                            </option>

                        </select>

                    </div>

                    <div>

                        <label>Speaking Time</label>

                        <select id="stmDuration">

                            <option value="30">
                                30 seconds
                            </option>

                            <option value="60">
                                1 minute
                            </option>

                            <option value="120" selected>
                                2 minutes
                            </option>

                            <option value="180">
                                3 minutes
                            </option>

                        </select>

                    </div>

                </div>

                <label>Target Vocabulary</label>

                <textarea id="stmVocabulary"
                          maxlength="2000"
                          placeholder="kindred spirits, struggle with, overcome, deserve">
                </textarea>

                <p class="stm-muted">

                    Separate the words and expressions
                    using commas.

                </p>

                <label>Assign To</label>

                <select id="stmAssignedTo">

                    <option value="all">
                        All Active Students
                    </option>

                </select>

                <label>AI Feedback Focus</label>

                <select id="stmFeedbackFocus">

                    <option value="comprehensive">
                        Comprehensive Speaking Feedback
                    </option>

                    <option value="grammar">
                        Grammatical Accuracy
                    </option>

                    <option value="vocabulary">
                        Vocabulary and Natural English
                    </option>

                    <option value="fluency">
                        Fluency and Coherence
                    </option>

                    <option value="pronunciation">
                        Pronunciation
                    </option>

                    <option value="ielts">
                        IELTS Speaking Practice
                    </option>

                </select>

                <div class="stm-row">

                    <button id="stmPublish"
                            class="stm-btn stm-primary"
                            type="submit">

                        + Publish Speaking Task

                    </button>

                    <button id="stmReset"
                            class="stm-btn stm-secondary"
                            type="button">

                        Reset Form

                    </button>

                </div>

            </form>

            <div id="stmStatus"
                 class="stm-status"
                 role="status"
                 hidden>
            </div>

        </div>

        <div class="stm-panel">

            <h2>Published Speaking Tasks</h2>

            <div class="stm-row">

                <button id="stmRefresh"
                        class="stm-btn stm-secondary">

                    ↻ Refresh Tasks

                </button>

            </div>

            <input id="stmSearch"
                   placeholder="Search speaking tasks...">

            <div id="stmTaskList"></div>

        </div>

        <div class="stm-panel"
             id="stmResponsePanel"
             hidden>

            <h2>Student Responses & AI Feedback</h2>

            <div id="stmResponseList"></div>

        </div>

    `;

    document.body.appendChild(dialog);

    dialog.addEventListener("close", () => {

        dialog.remove();

        editingId = null;

        tasks = [];
        students = [];

    });

    $("stmClose").onclick = () => {

        if (!busy) dialog.close();

    };

    dialog.addEventListener("cancel", event => {

        if (busy) event.preventDefault();

    });

    $("stmForm").onsubmit = publishTask;

    $("stmReset").onclick = resetForm;

    $("stmSearch").oninput = renderTasks;

    $("stmRefresh").onclick = () => {

        loadTasks().catch(error => {

            status(error.message);

        });

    };

    dialog.showModal();

    try {

        await loadStudents();

        await loadTasks();

    } catch(error) {

        status(error.message);

    }

}


// STATUS MESSAGES

function status(message, success = false) {

    const element = $("stmStatus");

    if (!element) return;

    element.hidden = false;

    element.textContent = message;

    element.style.background =
        success ? "#dff5e9" : "#fce4e6";

    element.style.color =
        success ? "#16744a" : "#b33243";

}


// LOAD STUDENTS

async function loadStudents() {

    await checkTeacher();

    const snapshot = await getDocs(

        query(
            collection(db, "users"),
            where("role", "==", "student")
        )

    );

    students = snapshot.docs.map(record => ({

        ...record.data(),

        id: record.id

    }));

    const select = $("stmAssignedTo");

    if (!select) return;

    select.replaceChildren(

        new Option("All Active Students", "all")

    );

    students
        .filter(student => student.status === "active")
        .forEach(student => {

            select.add(

                new Option(
                    student.name ||
                    student.email ||
                    student.id,

                    student.id
                )

            );

        });

}


// PUBLISH TASK

async function publishTask(event) {

    event.preventDefault();

    if (busy) return;

    busy = true;

    const button = $("stmPublish");

    button.disabled = true;

    button.textContent = "Saving...";

    try {

        await checkTeacher();

        const title = $("stmTitle").value.trim();

        const question = $("stmQuestion").value.trim();

        if (!title || !question) {

            throw new Error(
                "Please enter a title and speaking question."
            );

        }

        const task = {

            title,

            question,

            type: $("stmType").value,

            level: $("stmLevel").value,

            instructions:
                $("stmInstructions").value.trim(),

            questionAZ:
                $("stmAzerbaijani").value.trim(),

            preparationSeconds:
                Number($("stmPreparation").value),

            speakingSeconds:
                Number($("stmDuration").value),

            targetVocabulary:

                $("stmVocabulary").value

                    .split(",")

                    .map(word => word.trim())

                    .filter(Boolean)

                    .slice(0,50),

            assignedTo:
                $("stmAssignedTo").value,

            feedbackFocus:
                $("stmFeedbackFocus").value,

            updatedAt:
                serverTimestamp()

        };

        if (editingId) {

            await updateDoc(

                doc(db, "speakingTasks", editingId),

                task

            );

        } else {

            await addDoc(

                collection(db, "speakingTasks"),

                {

                    ...task,

                    createdAt: serverTimestamp()

                }

            );

        }

        resetForm(true);

        status(

            "Speaking task saved successfully!",

            true

        );

        try {

            await loadTasks();

        } catch(error) {

            status(
                "Task saved, but the list could not be refreshed: "
                + error.message
            );

        }

    } catch(error) {

        status(

            "Unable to save the task: " + error.message

        );

    } finally {

        busy = false;

        button.disabled = false;

        button.textContent = editingId
            ? "Save Changes"
            : "+ Publish Speaking Task";

    }

}


// RESET FORM

function resetForm(force = false) {

    if (busy && force !== true) return;

    editingId = null;

    $("stmForm").reset();

    $("stmFormTitle").textContent =

        "Create New Speaking Task";

    $("stmPublish").textContent =

        "+ Publish Speaking Task";

}


// LOAD TASKS

async function loadTasks() {

    await checkTeacher();

    const snapshot = await getDocs(

        collection(db, "speakingTasks")

    );

    tasks = snapshot.docs.map(record => ({

        ...record.data(),

        id: record.id

    }));

    tasks.sort((a,b) =>

        (b.createdAt?.seconds || 0) -

        (a.createdAt?.seconds || 0)

    );

    renderTasks();

}


function studentName(uid) {

    if (uid === "all") {

        return "All Active Students";

    }

    const student = students.find(
        item => item.id === uid
    );

    return student?.name ||
        student?.email ||
        uid;

}


// DISPLAY TASKS

function renderTasks() {

    if (!$("stmTaskList")) return;

    const search =
        $("stmSearch").value.toLowerCase().trim();

    const filtered = tasks.filter(task =>

        [

            task.title,

            task.question,

            task.type,

            task.level

        ].join(" ").toLowerCase().includes(search)

    );

    $("stmTaskList").innerHTML = filtered.map(task => `

        <div class="stm-task">

            <span class="stm-tag">

                ${escapeHTML(task.level)}

            </span>

            <span class="stm-tag">

                ${escapeHTML(task.type)}

            </span>

            <h3>

                ${escapeHTML(task.title)}

            </h3>

            <p>

                ${escapeHTML(task.question)}

            </p>

            <p class="stm-muted">

                Assigned to:

                ${escapeHTML(
                    studentName(task.assignedTo)
                )}

                <br>

                Preparation:

                ${Number(task.preparationSeconds)} seconds

                <br>

                Speaking time:

                ${Number(task.speakingSeconds)} seconds

            </p>

            <div>

                ${(task.targetVocabulary || []).map(

                    word => `

                        <span class="stm-tag">

                            ${escapeHTML(word)}

                        </span>

                    `

                ).join("")}

            </div>

            <div class="stm-row">

                <button

                    class="stm-btn stm-secondary"

                    data-stm-edit="${escapeHTML(task.id)}">

                    ✏️ Edit

                </button>

                <button

                    class="stm-btn stm-primary"

                    data-stm-responses="${escapeHTML(task.id)}">

                    📊 Student Responses

                </button>

                <button

                    class="stm-btn stm-danger"

                    data-stm-delete="${escapeHTML(task.id)}">

                    Delete

                </button>

            </div>

        </div>

    `).join("") ||

    "<p>No speaking tasks published yet.</p>";

    document.querySelectorAll("[data-stm-edit]")
        .forEach(button => {

            button.onclick = () => {

                editTask(button.dataset.stmEdit);

            };

        });

    document.querySelectorAll("[data-stm-delete]")
        .forEach(button => {

            button.onclick = () => {

                removeTask(button.dataset.stmDelete)

                    .catch(error => status(error.message));

            };

        });

    document.querySelectorAll("[data-stm-responses]")
        .forEach(button => {

            button.onclick = () => {

                viewResponses(button.dataset.stmResponses)

                    .catch(error => status(error.message));

            };

        });

}


// EDIT TASK

function editTask(id) {

    if (busy) return;

    const task = tasks.find(item => item.id === id);

    if (!task) return;

    editingId = id;

    $("stmTitle").value = task.title || "";

    $("stmQuestion").value = task.question || "";

    $("stmType").value = task.type;

    $("stmLevel").value = task.level;

    $("stmInstructions").value =

        task.instructions || "";

    $("stmAzerbaijani").value =

        task.questionAZ || "";

    $("stmPreparation").value =

        task.preparationSeconds;

    $("stmDuration").value =

        task.speakingSeconds;

    $("stmVocabulary").value =

        (task.targetVocabulary || []).join(", ");

    const assignment = $("stmAssignedTo");

    if (
        ![...assignment.options].some(
            option => option.value === task.assignedTo
        )
    ) {

        assignment.add(
            new Option(
                studentName(task.assignedTo),
                task.assignedTo
            )
        );

    }

    assignment.value = task.assignedTo;

    $("stmFeedbackFocus").value =

        task.feedbackFocus || "comprehensive";

    $("stmFormTitle").textContent =

        "Edit Speaking Task";

    $("stmPublish").textContent =

        "Save Changes";

    $("stmFormTitle").scrollIntoView({

        behavior: "smooth"

    });

}


// DELETE TASK

async function removeTask(id) {

    if (busy) return;

    if (!confirm(

        "Delete this speaking task? Existing student responses will be retained."

    )) return;

    busy = true;

    try {

        await checkTeacher();

        const responses = await getDocs(

            query(

                collection(db,"speakingResponses"),

                where("taskId","==",id)

            )

        );

        if (!responses.empty) {

            throw new Error(
                "This task has student responses and cannot be deleted."
            );

        }

        await deleteDoc(

            doc(db,"speakingTasks",id)

        );

        if (editingId === id) {

            resetForm(true);

        }

        status("Speaking task deleted.", true);

        await loadTasks();

    } finally {

        busy = false;

    }

}


// VIEW STUDENT RESPONSES

async function viewResponses(taskId) {

    await checkTeacher();

    const snapshot = await getDocs(

        query(

            collection(db,"speakingResponses"),

            where("taskId","==",taskId)

        )

    );

    const list = $("stmResponseList");

    if (!list) return;

    list.replaceChildren();

    const task = tasks.find(
        item => item.id === taskId
    );

    const title = document.createElement("h3");

    title.textContent = task?.title || "Speaking Task";

    list.appendChild(title);

    if (snapshot.empty) {

        const message = document.createElement("p");

        message.textContent =

            "No student responses yet.";

        list.appendChild(message);

    }

    snapshot.docs.forEach(record => {

        const response = record.data();

        const card = document.createElement("div");

        card.className = "stm-task";

        const heading = document.createElement("h3");

        heading.textContent =

            studentName(response.studentId);

        const date = document.createElement("p");

        date.className = "stm-muted";

        date.textContent =

            response.createdAt?.toDate()
                .toLocaleString() || "";

        const transcriptTitle =
            document.createElement("h4");

        transcriptTitle.textContent =
            "Student Transcript";

        const transcript =
            document.createElement("div");

        transcript.className = "stm-response";

        transcript.textContent =

            response.transcript || "No transcript.";

        const feedbackTitle =
            document.createElement("h4");

        feedbackTitle.textContent =

            "AI Practice Feedback";

        const feedback =
            document.createElement("div");

        feedback.className = "stm-response";

        feedback.textContent =

            response.feedback || "No feedback.";

        card.append(

            heading,

            date,

            transcriptTitle,

            transcript,

            feedbackTitle,

            feedback

        );

        list.appendChild(card);

    });

    $("stmResponsePanel").hidden = false;

    $("stmResponsePanel").scrollIntoView({

        behavior:"smooth"

    });

}


// INITIALISE

onAuthStateChanged(auth, async user => {

    $("speakingTaskManagerLink")?.remove();

    $("speakingTaskDialog")?.remove();

    tasks = [];
    students = [];

    if (!user || user.uid !== TEACHER_UID) return;

    try {

        await checkTeacher();

        installMenu();

    } catch(error) {

        console.error(
            "Speaking Task Manager:",
            error
        );

    }

});
