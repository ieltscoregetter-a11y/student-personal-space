
import { auth, db } from "./firebase-config.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    writeBatch,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    examCollections,
    getTopics,
    getSubtopics,
    getTopicPath
} from "./abituriyent-topics.js";


const TEACHER_UID =
    "KeJvbOCSSMf3XuzNh2gs4uNnGUR2";

const $ = id => document.getElementById(id);

let editingId = null;
let saving = false;
let allowed = false;


// =====================================
// TEACHER ACCESS
// =====================================

async function verifyTeacher() {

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

    return user;

}


// =====================================
// STYLES
// =====================================

const style = document.createElement("style");

style.textContent = `

#abtBuilderLink {

    background:#20796c;
    color:white;
    border:0;
    border-radius:10px;
    padding:14px;
    cursor:pointer;
    font-weight:600;

}

#abtBuilder {

    width:min(1150px,96vw);
    max-height:92vh;
    border:0;
    border-radius:20px;
    padding:0;
    background:#f3f6fa;
    color:#203044;
    overflow:auto;

}

#abtBuilder::backdrop {

    background:#142e3688;

}

.abt-header {

    background:linear-gradient(
        120deg,#15483f,#20796c
    );

    color:white;
    padding:25px;

}

.abt-header h2 {

    margin:0;
    color:white;

}

.abt-body {

    padding:25px;

}

.abt-card {

    background:white;
    border:1px solid #dfe7ed;
    border-radius:15px;
    padding:22px;
    margin-bottom:20px;

}

.abt-grid {

    display:grid;
    grid-template-columns:
        repeat(2,minmax(0,1fr));
    gap:15px;

}

#abtBuilder input,
#abtBuilder select,
#abtBuilder textarea {

    width:100%;
    padding:12px;
    border:1px solid #dce0ec;
    border-radius:8px;
    box-sizing:border-box;
    font:inherit;
    margin:6px 0 15px;
    background:white;
    color:#203044;

}

#abtBuilder input[type=checkbox] {

    width:auto;

}

#abtBuilder label {

    display:block;
    font-size:14px;
    font-weight:600;

}

.abt-button {

    background:#20796c;
    color:white;
    padding:12px 18px;
    border:0;
    border-radius:8px;
    cursor:pointer;
    margin:5px;
    font-weight:600;

}

.abt-secondary {

    background:#e7efec;
    color:#245c51;

}

.abt-danger {

    background:#fce4e4;
    color:#b42332;

}

.abt-question {

    background:#f7f8fc;
    border:1px solid #dce3ec;
    padding:20px;
    border-radius:12px;
    margin:15px 0;

}

.abt-row {

    display:flex;
    align-items:center;
    flex-wrap:wrap;
    gap:10px;

}

.abt-message {

    padding:15px;
    background:#e0f3e9;
    color:#176e43;
    border-radius:9px;
    margin:15px 0;
    white-space:pre-wrap;

}

.abt-error {

    background:#fce4e4;
    color:#b42332;

}

.abt-muted {

    font-size:13px;
    color:#748297;
    line-height:1.7;

}

#abtBuilder [hidden] {

    display:none!important;

}

@media(max-width:650px) {

    .abt-grid {

        grid-template-columns:1fr;

    }

    .abt-body {

        padding:15px;

    }

}

`;

document.head.appendChild(style);


// =====================================
// HELPERS
// =====================================

function node(tag, text, className) {

    const item = document.createElement(tag);

    if (text !== undefined) {

        item.textContent = String(text);

    }

    if (className) {

        item.className = className;

    }

    return item;

}

function makeButton(
    text,
    handler,
    className = ""
) {

    const item = node(
        "button",
        text,
        "abt-button " + className
    );

    item.type = "button";

    item.onclick = handler;

    return item;

}

function message(text, error = false) {

    const item = $("abtMessage");

    if (!item) return;

    item.hidden = false;

    item.className = error
        ? "abt-message abt-error"
        : "abt-message";

    item.textContent = text;

}


// =====================================
// ADD TEACHER MENU
// =====================================

onAuthStateChanged(auth, async user => {

    allowed = false;

    $("abtBuilderLink")?.remove();

    $("abtBuilder")?.remove();

    if (!user || user.uid !== TEACHER_UID) {

        return;

    }

    try {

        await verifyTeacher();

        if (auth.currentUser?.uid !== user.uid) {

            return;

        }

        allowed = true;

        const link = makeButton(
            "📝 Abituriyent Test Builder",
            openBuilder
        );

        link.id = "abtBuilderLink";

        const academy =
            $("abituriyentManagerLink");

        const logout =
            $("logout");

        if (academy) {

            academy.after(link);

        } else if (logout) {

            logout.before(link);

        } else {

            document.querySelector(".sidebar")
                ?.appendChild(link);

        }

    } catch (error) {

        console.error(error);

    }

});


// =====================================
// MAIN BUILDER
// =====================================

async function openBuilder() {

    if (!allowed) return;

    try {

        await verifyTeacher();

    } catch (error) {

        alert(error.message);

        return;

    }

    if (!$("abtBuilder")) {

        const dialog =
            document.createElement("dialog");

        dialog.id = "abtBuilder";

        dialog.innerHTML = `

        <div class="abt-header">

            <div class="abt-row"
                 style="justify-content:space-between">

                <div>

                    <h2>Abituriyent Test Builder</h2>

                    <p style="color:#d5eee7">

                        DİM Exam Preparation

                    </p>

                </div>

                <button id="abtClose"
                        class="abt-button abt-secondary">

                    Close ✕

                </button>

            </div>

        </div>

        <div class="abt-body">

            <div id="abtMessage" hidden></div>

            <form id="abtForm">

                <div class="abt-card">

                    <h2>Test Information</h2>

                    <label>Test Collection</label>

                    <select id="abtCollection"></select>

                    <label>Main Topic</label>

                    <select id="abtTopic"></select>

                    <label>Subtopic</label>

                    <select id="abtSubtopic"></select>

                    <label>Test Title</label>

                    <input id="abtTitle"
                           required
                           maxlength="160"
                           placeholder="The Noun – Test 01">

                    <div class="abt-grid">

                        <div>

                            <label>Difficulty</label>

                            <select id="abtDifficulty">

                                <option value="easy">
                                    Basic
                                </option>

                                <option value="medium">
                                    Intermediate
                                </option>

                                <option value="hard">
                                    Advanced
                                </option>

                                <option value="exam">
                                    DİM-style
                                </option>

                            </select>

                        </div>

                        <div>

                            <label>Test Mode</label>

                            <select id="abtMode">

                                <option value="practice">
                                    Practice
                                </option>

                                <option value="assessment">
                                    Assessment
                                </option>

                                <option value="timed">
                                    Timed Test
                                </option>

                            </select>

                        </div>

                    </div>

                    <label>Time Limit (minutes)</label>

                    <input id="abtMinutes"
                           type="number"
                           min="1"
                           max="180"
                           value="30">

                    <label>Instructions</label>

                    <textarea id="abtInstructions"
                              rows="3">Choose the correct variant.</textarea>

                </div>


                <div class="abt-card">

                    <h2>Bulk Import</h2>

                    <p class="abt-muted">

                        Paste questions in JSON format.
                        Imported questions will appear below
                        for editing and verification.

                    </p>

                    <textarea id="abtImport"
                              rows="9"
                              placeholder="Paste JSON questions here..."></textarea>

                    <button id="abtImportButton"
                            type="button"
                            class="abt-button">

                        Import Questions

                    </button>

                </div>


                <div class="abt-card">

                    <div class="abt-row"
                         style="justify-content:space-between">

                        <h2>

                            Questions:

                            <span id="abtCount">0</span>

                        </h2>

                        <button id="abtAddQuestion"
                                type="button"
                                class="abt-button abt-secondary">

                            + Add Question

                        </button>

                    </div>

                    <div id="abtQuestions"></div>

                </div>


                <div class="abt-card">

                    <label>

                        <input type="checkbox"
                               id="abtPublished">

                        Publish to Abituriyent students

                    </label>

                    <button type="submit"
                            id="abtSave"
                            class="abt-button">

                        Save Test

                    </button>

                    <button type="button"
                            id="abtReset"
                            class="abt-button abt-secondary">

                        Create New Test

                    </button>

                </div>

            </form>


            <div class="abt-card">

                <div class="abt-row"
                     style="justify-content:space-between">

                    <h2>Existing Tests</h2>

                    <button id="abtRefresh"
                            class="abt-button abt-secondary">

                        Refresh

                    </button>

                </div>

                <div id="abtExisting"></div>

            </div>

        </div>

        `;

        document.body.appendChild(dialog);

        initialiseBuilder();

    }

    if (!$("abtBuilder").open) {

        $("abtBuilder").showModal();

    }

    await loadTests();

}


// =====================================
// TOPIC SELECTORS
// =====================================

function populateSelect(select, items) {

    select.replaceChildren();

    items.forEach(item => {

        select.add(
            new Option(item.title, item.id)
        );

    });

}

function updateTopics() {

    populateSelect(

        $("abtTopic"),

        getTopics($("abtCollection").value)

    );

    updateSubtopics();

}

function updateSubtopics() {

    populateSelect(

        $("abtSubtopic"),

        getSubtopics(

            $("abtCollection").value,

            $("abtTopic").value

        )

    );

}


// =====================================
// INITIALISE FORM
// =====================================

function initialiseBuilder() {

    populateSelect(

        $("abtCollection"),

        examCollections

    );

    updateTopics();

    $("abtCollection").onchange =
        updateTopics;

    $("abtTopic").onchange =
        updateSubtopics;

    $("abtClose").onclick = () => {

        if (!saving) {

            $("abtBuilder").close();

        }

    };

    $("abtAddQuestion").onclick =
        () => addQuestion();

    $("abtImportButton").onclick =
        importQuestions;

    $("abtReset").onclick = () => {

        if (!saving) resetForm();

    };

    $("abtRefresh").onclick =
        loadTests;

    $("abtForm").onsubmit =
        saveTest;

    addQuestion();

}


// =====================================
// QUESTION BUILDER
// =====================================

function addQuestion(data = {}) {

    const container =
        $("abtQuestions");

    if (container.children.length >= 100) {

        message(
            "Maximum 100 questions per test.",
            true
        );

        return;

    }

    const card = node(
        "div",
        undefined,
        "abt-question"
    );

    card.innerHTML = `

        <h3 class="abt-question-number"></h3>

        <label>Question</label>

        <textarea class="abt-text"
                  rows="3"
                  required></textarea>

        <div class="abt-grid">

            <div>

                <label>Option A</label>

                <input class="abt-option" required>

            </div>

            <div>

                <label>Option B</label>

                <input class="abt-option" required>

            </div>

            <div>

                <label>Option C</label>

                <input class="abt-option" required>

            </div>

            <div>

                <label>Option D</label>

                <input class="abt-option" required>

            </div>

            <div>

                <label>Option E</label>

                <input class="abt-option" required>

            </div>

        </div>

        <label>Correct Answer</label>

        <select class="abt-correct">

            <option value="0">A</option>

            <option value="1">B</option>

            <option value="2">C</option>

            <option value="3">D</option>

            <option value="4">E</option>

        </select>

        <label>Explanation in Azerbaijani</label>

        <textarea class="abt-explanation"
                  rows="3"></textarea>

    `;

    card.querySelector(".abt-text").value =
        data.question || "";

    card.querySelectorAll(".abt-option")

        .forEach((input, index) => {

            input.value =
                data.options?.[index] || "";

        });

    card.querySelector(".abt-correct").value =
        String(data.correct ?? 0);

    card.querySelector(".abt-explanation").value =
        data.explanation || "";

    card.appendChild(

        makeButton(

            "Remove Question",

            () => {

                card.remove();

                updateQuestionNumbers();

            },

            "abt-danger"

        )

    );

    container.appendChild(card);

    updateQuestionNumbers();

}


function updateQuestionNumbers() {

    const cards = [
        ...$("abtQuestions").children
    ];

    cards.forEach((card, index) => {

        card.querySelector(
            ".abt-question-number"
        ).textContent =
            "Question " + (index + 1);

    });

    $("abtCount").textContent =
        cards.length;

}


// =====================================
// BULK IMPORT
// =====================================

function importQuestions() {

    if (saving) return;

    try {

        const data = JSON.parse(

            $("abtImport").value.trim()

        );

        const questions = Array.isArray(data)
            ? data
            : data.questions;

        if (
            !Array.isArray(questions) ||
            !questions.length ||
            questions.length > 100
        ) {

            throw new Error(

                "Import must contain 1–100 questions."

            );

        }

        const normalised = questions.map(
            (question, index) => {

                let correct = question.correct;

                if (
                    typeof correct === "string" &&
                    /^[A-E]$/i.test(correct)
                ) {

                    correct = correct
                        .toUpperCase()
                        .charCodeAt(0) - 65;

                }

                if (
                    typeof question.question !== "string" ||
                    !question.question.trim() ||
                    !Array.isArray(question.options) ||
                    question.options.length !== 5 ||
                    !question.options.every(
                        option =>
                            typeof option === "string" &&
                            option.trim()
                    ) ||
                    !Number.isInteger(correct) ||
                    correct < 0 ||
                    correct > 4
                ) {

                    throw new Error(

                        "Invalid question: " +
                        (index + 1)

                    );

                }

                return {

                    question:
                        question.question.trim(),

                    options:
                        question.options.map(
                            option => option.trim()
                        ),

                    correct,

                    explanation:
                        String(
                            question.explanation || ""
                        )

                };

            }
        );

        if (
            $("abtQuestions").children.length &&
            !confirm(
                "Replace the current questions with the imported questions?"
            )
        ) {

            return;

        }

        $("abtQuestions").replaceChildren();

        normalised.forEach(addQuestion);

        message(

            normalised.length +
            " questions imported successfully."

        );

    } catch (error) {

        message(
            error.message,
            true
        );

    }

}


// =====================================
// SAVE TEST AND PRIVATE ANSWER KEY
// =====================================

async function saveTest(event) {

    event.preventDefault();

    if (saving) return;

    saving = true;

    $("abtSave").disabled = true;

    try {

        const teacher =
            await verifyTeacher();

        const questions = [

            ...$("abtQuestions").children

        ].map(card => ({

            question:

                card.querySelector(
                    ".abt-text"
                ).value.trim(),

            options:

                [...card.querySelectorAll(
                    ".abt-option"
                )].map(
                    input => input.value.trim()
                ),

            correct:

                Number(
                    card.querySelector(
                        ".abt-correct"
                    ).value
                ),

            explanation:

                card.querySelector(
                    ".abt-explanation"
                ).value.trim()

        }));

        if (!questions.length) {

            throw new Error(

                "Add at least one question."

            );

        }

        questions.forEach((question, index) => {

            if (
                !question.question ||
                question.options.some(
                    option => !option
                ) ||
                new Set(
                    question.options.map(
                        option => option.toLowerCase()
                    )
                ).size !== 5 ||
                !Number.isInteger(question.correct) ||
                question.correct < 0 ||
                question.correct > 4
            ) {

                throw new Error(

                    "Check question " +
                    (index + 1)

                );

            }

        });

        const collectionId =
            $("abtCollection").value;

        const topicId =
            $("abtTopic").value;

        const subtopicId =
            $("abtSubtopic").value;

        const title =
            $("abtTitle").value.trim();

        if (
            !title ||
            !collectionId ||
            !topicId ||
            !subtopicId
        ) {

            throw new Error(

                "Complete the test information."

            );

        }

        const testRef = editingId

            ? doc(
                db,
                "abituriyentTests",
                editingId
            )

            : doc(
                collection(
                    db,
                    "abituriyentTests"
                )
            );

        const keyRef = doc(

            db,

            "abituriyentAnswerKeys",

            testRef.id

        );

        const testData = {

            programme: "abituriyent",

            title,

            collectionId,

            topicId,

            subtopicId,

            topicPath:

                getTopicPath(

                    collectionId,

                    topicId,

                    subtopicId

                ),

            difficulty:
                $("abtDifficulty").value,

            mode:
                $("abtMode").value,

            minutes:
                Number($("abtMinutes").value),

            instructions:
                $("abtInstructions").value.trim(),

            published:
                $("abtPublished").checked,

            questionCount:
                questions.length,

            questions:

                questions.map(question => ({

                    question:
                        question.question,

                    options:
                        question.options

                })),

            updatedAt:
                serverTimestamp()

        };

        if (!editingId) {

            testData.createdAt =
                serverTimestamp();

            testData.createdBy =
                teacher.uid;

        }

        const batch = writeBatch(db);

        batch.set(

            testRef,

            testData,

            { merge: true }

        );

        batch.set(

            keyRef,

            {

                testId: testRef.id,

                answers:

                    questions.map(
                        question => question.correct
                    ),

                explanations:

                    questions.map(
                        question => question.explanation
                    ),

                updatedAt:
                    serverTimestamp()

            }

        );

        await batch.commit();

        message(

            testData.published

                ? "Test saved and published."

                : "Test saved as draft."

        );

        resetForm(false);

        await loadTests();

    } catch (error) {

        message(
            error.message,
            true
        );

    } finally {

        saving = false;

        $("abtSave").disabled = false;

    }

}


// =====================================
// RESET FORM
// =====================================

function resetForm(clearMessage = true) {

    editingId = null;

    $("abtForm").reset();

    updateTopics();

    $("abtQuestions").replaceChildren();

    $("abtSave").textContent =
        "Save Test";

    $("abtImport").value = "";

    if (clearMessage) {

        $("abtMessage").hidden = true;

    }

    addQuestion();

}


// =====================================
// EXISTING TESTS
// =====================================

async function loadTests() {

    const container =
        $("abtExisting");

    if (!container) return;

    container.textContent =
        "Loading tests...";

    try {

        await verifyTeacher();

        const snapshot = await getDocs(

            collection(
                db,
                "abituriyentTests"
            )

        );

        container.replaceChildren();

        if (snapshot.empty) {

            container.textContent =
                "No tests created yet.";

            return;

        }

        const tests = snapshot.docs.map(
            item => ({
                ...item.data(),
                id: item.id
            })
        );

        tests.sort(
            (a,b) => String(a.title)
                .localeCompare(String(b.title))
        );

        tests.forEach(test => {

            const card = node(

                "div",

                undefined,

                "abt-question"

            );

            card.append(

                node("h3", test.title),

                node(
                    "p",
                    test.topicPath || "",
                    "abt-muted"
                ),

                node(

                    "p",

                    test.questionCount +
                    " questions · " +
                    test.difficulty +
                    " · " +
                    (
                        test.published
                        ? "Published"
                        : "Draft"
                    )

                )

            );

            card.append(

                makeButton(

                    "Edit Test",

                    () => editTest(test),

                    "abt-secondary"

                ),

                makeButton(

                    test.published
                        ? "Unpublish"
                        : "Publish",

                    () => changePublication(test)

                ),

                makeButton(

                    "Delete",

                    () => deleteTest(test),

                    "abt-danger"

                )

            );

            container.appendChild(card);

        });

    } catch (error) {

        container.textContent =
            error.message;

    }

}


// =====================================
// EDIT TEST
// =====================================

async function editTest(test) {

    if (saving) return;

    try {

        await verifyTeacher();

        const key = await getDoc(

            doc(

                db,

                "abituriyentAnswerKeys",

                test.id

            )

        );

        if (!key.exists()) {

            throw new Error(

                "Answer key not found."

            );

        }

        const answers = key.data();

        if (
            !Array.isArray(answers.answers) ||
            answers.answers.length !==
                test.questions.length
        ) {

            throw new Error(

                "Invalid answer key."

            );

        }

        editingId = test.id;

        $("abtCollection").value =
            test.collectionId;

        updateTopics();

        $("abtTopic").value =
            test.topicId;

        updateSubtopics();

        $("abtSubtopic").value =
            test.subtopicId;

        $("abtTitle").value =
            test.title;

        $("abtDifficulty").value =
            test.difficulty;

        $("abtMode").value =
            test.mode;

        $("abtMinutes").value =
            test.minutes || 30;

        $("abtInstructions").value =
            test.instructions || "";

        $("abtPublished").checked =
            test.published === true;

        $("abtQuestions").replaceChildren();

        test.questions.forEach(
            (question,index) => {

                addQuestion({

                    ...question,

                    correct:

                        answers.answers[index],

                    explanation:

                        answers.explanations?.[index]

                });

            }
        );

        $("abtSave").textContent =
            "Update Test";

        $("abtForm").scrollIntoView({

            behavior:"smooth"

        });

    } catch (error) {

        message(
            error.message,
            true
        );

    }

}


// =====================================
// PUBLISH / UNPUBLISH
// =====================================

async function changePublication(test) {

    if (saving) return;

    try {

        await verifyTeacher();

        const key = await getDoc(

            doc(
                db,
                "abituriyentAnswerKeys",
                test.id
            )

        );

        if (!test.published && !key.exists()) {

            throw new Error(

                "Cannot publish without an answer key."

            );

        }

        const batch = writeBatch(db);

        batch.update(

            doc(

                db,

                "abituriyentTests",

                test.id

            ),

            {

                published:
                    !test.published,

                updatedAt:
                    serverTimestamp()

            }

        );

        await batch.commit();

        await loadTests();

        message("Publication status updated.");

    } catch (error) {

        message(
            error.message,
            true
        );

    }

}


// =====================================
// DELETE TEST
// =====================================

async function deleteTest(test) {

    if (saving) return;

    if (!confirm(

        "Delete this test and its answer key?"

    )) return;

    try {

        await verifyTeacher();

        const batch = writeBatch(db);

        batch.delete(

            doc(
                db,
                "abituriyentTests",
                test.id
            )

        );

        batch.delete(

            doc(
                db,
                "abituriyentAnswerKeys",
                test.id
            )

        );

        await batch.commit();

        if (editingId === test.id) {

            resetForm();

        }

        await loadTests();

        message("Test deleted.");

    } catch (error) {

        message(
            error.message,
            true
        );

    }

}
