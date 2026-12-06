
import { auth } from "./firebase-config.js";

import {
    getPublishedListeningTests,
    getListeningTest,
    analyseAnswer,
    gradeMultipleSelect,
    buildRecommendations,
    estimateBand,
    createAudioPlayer,
    destroyAudioPlayer,
    toggleAudio,
    pauseAudio,
    seekAudio,
    setAudioSpeed,
    formatAudioTime,
    saveListeningProgress,
    getListeningProgress
} from "./listening-engine.js";

import {
    saveProgress
} from "./progress-manager.js";

const $ = id => document.getElementById(id);

let currentTest = null;

let state = null;

let teacherPreview = false;

let records = [];

let saveQueue = Promise.resolve();

let pending = 0;

let saveError = false;

let notesTimer = null;

let audioLoaded = false;

let opening = false;

let sessionVersion = 0;


function esc(value = "") {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

}


function clone(value) {

    return JSON.parse(JSON.stringify(value));

}


function newState() {

    return {

        currentPart: 0,

        answers: {},

        checkedParts: [],

        results: {},

        notes: {},

        answeredCount: 0,

        attemptId: crypto.randomUUID(),

        testVersion: currentTest.version || 1

    };

}


function getPart() {

    return currentTest.parts[state.currentPart];

}


function allQuestions(part) {

    return part.groups.flatMap(group => group.questions);

}


function hasAnswer(value) {

    return Array.isArray(value)

        ? value.length > 0

        : String(value ?? "").trim().length > 0;

}


function countAnswered(part) {

    return allQuestions(part).reduce((total, q) => {

        const answer = state.answers[q.number];

        return total + (

            Array.isArray(answer)

                ? answer.length

                : hasAnswer(answer) ? 1 : 0

        );

    }, 0);

}


function isChecked() {

    return state.checkedParts.includes(state.currentPart);

}


function status(message, color = "#c4d8ed") {

    $("saveStatus").textContent = message;

    $("saveStatus").style.color = color;

}


// ==========================================
// INITIALISE
// ==========================================

export async function initListeningApp(isTeacher = false) {

    sessionVersion++;

    teacherPreview = isTeacher;

    currentTest = null;

    state = null;

    records = [];

    audioLoaded = false;

    opening = false;

    destroyAudioPlayer();

    $("testWorkspace").hidden = true;

    $("listeningHome").hidden = false;

    bindControls();

    if (!teacherPreview) {

        try {

            records = await getListeningProgress();

        } catch (error) {

            status("Unable to load saved progress", "#ffc3c3");

            $("testList").textContent =

                "Progress could not be loaded. Refresh the page before starting a test.";

            return;

        }

    }

    renderHome();

}


// ==========================================
// HOME PAGE
// ==========================================

function renderHome() {

    const tests = getPublishedListeningTests();

    $("testList").innerHTML = tests.map(test => {

        const record = records.find(r =>

            r.activityId === encodeURIComponent(

                "listening__" + test.id

            )

        );

        const finished =

            record?.state?.checkedParts?.length === 4;

        const action = finished

            ? "Review Results"

            : record

                ? "Continue Test"

                : "Start Test";

        return `

            <article class="test-card">

                <h2>${esc(test.title)}</h2>

                <p class="muted">

                    Academic Listening · 4 Parts · 40 Questions

                </p>

                <p>

                    ${record

                        ? `${record.state?.checkedParts?.length || 0}/4 parts checked`

                        : "Not started"}

                </p>

                <button class="btn btn-primary"

                    data-test="${esc(test.id)}">

                    ${action} →

                </button>

            </article>

        `;

    }).join("") ||

    '<div class="empty-message">No tests published.</div>';


    document.querySelectorAll("[data-test]")

        .forEach(button => {

            button.onclick = () => openTest(button.dataset.test);

        });

    renderHistory();

}


// ==========================================
// OPEN OR RESUME TEST
// ==========================================

async function openTest(testId) {

    if (opening) return;

    opening = true;

    const version = sessionVersion;

    try {

        await saveQueue;

        if (version !== sessionVersion) return;

        currentTest = getListeningTest(testId);

        if (!currentTest?.published) return;

        if (!teacherPreview) {

            records = await getListeningProgress();

        }

        const record = records.find(r =>

            r.activityId === encodeURIComponent(

                "listening__" + testId

            )

        );

        state = record?.state

            ? clone(record.state)

            : newState();

        if (state.testVersion !== (currentTest.version || 1)) {

            alert("This test has been updated. Its previous question version cannot be resumed.");

            return;

        }

        $("listeningHome").hidden = true;

        $("testWorkspace").hidden = false;

        $("testTitle").textContent = currentTest.title;

        $("testSubtitle").textContent =

            "Practice Mode · 40 Questions";

        audioLoaded = false;

        renderPart();

        await loadAudio();

    } catch (error) {

        status(error.message, "#ffc3c3");

    } finally {

        opening = false;

    }

}


// ==========================================
// SAVE STUDENT PROGRESS
// ==========================================

function persist() {

    if (!currentTest || !state || teacherPreview) {

        return Promise.resolve(true);

    }

    const uid = auth.currentUser?.uid;

    const test = currentTest;

    const version = sessionVersion;

    state.answeredCount = test.parts.reduce(

        (total, part) => total + countAnswered(part), 0

    );

    const snapshot = clone(state);

    pending++;

    status("Saving progress...");

    const job = saveQueue

        .catch(() => {})

        .then(async () => {

            if (

                auth.currentUser?.uid !== uid ||

                version !== sessionVersion

            ) {

                throw new Error("Account changed.");

            }

            await saveListeningProgress(test, snapshot);

            saveError = false;

            return true;

        })

        .catch(error => {

            console.error(error);

            saveError = true;

            status("Progress not saved", "#ffc3c3");

            return false;

        })

        .finally(() => {

            pending--;

            if (!pending && !saveError) {

                status("✓ Progress saved", "#a7f3c5");

            }

        });

    saveQueue = job;

    return job;

}


// ==========================================
// RENDER PART
// ==========================================

function renderPart() {

    const part = getPart();

    const locked = isChecked();

    $("partTitle").textContent =

        "PART " + part.number;

    $("questionRange").textContent =

        `Questions ${part.startQuestion}–${part.endQuestion}`;

    $("partInstructions").textContent = part.title;

    $("questionContent").innerHTML =

        part.groups.map(renderGroup).join("");

    $("studentNotes").value =

        state.notes[state.currentPart] || "";

    $("transcriptDetails").open = false;

    $("transcriptContent").textContent = locked

        ? part.transcript ||

          "Full transcript is not available yet. Review the explanations beside your results."

        : "The transcript is available after checking your answers.";

    $("copyTranscript").disabled =

        !locked || !part.transcript;

    $("checkAnswers").disabled = locked;

    $("checkAnswers").hidden = locked;

    $("retryPart").hidden = !locked;

    $("nextPart").hidden =

        !locked || state.currentPart === 3;

    $("overallResultsButton").disabled =

        state.checkedParts.length !== 4;

    $("partFeedback").innerHTML = locked

        ? renderFeedback(state.results[state.currentPart])

        : "";

    bindQuestions();

    renderNavigation();

    $("questionPanel").scrollTop = 0;

}


// ==========================================
// QUESTION GROUPS
// ==========================================

function renderGroup(group) {

    const instruction =

        group.type === "note-completion"

        ? `Complete the notes. Write ${group.instructions}.`

        : group.type === "multiple-select"

            ? "Choose TWO letters, A–E."

            : group.type === "matching"

                ? "Choose the correct letter, A–G."

                : "Choose the correct letter, A, B or C.";

    return `

        <section class="question-group">

            <strong>

                Questions ${group.startQuestion}–${group.endQuestion}

            </strong>

            <p>${esc(instruction)}</p>

            ${group.heading

                ? `<h3 style="text-align:center">${esc(group.heading)}</h3>`

                : ""}

            ${group.type === "matching"

                ? `<div class="feedback-box">

                    ${group.options.map((option,i) =>

                        `<div>${String.fromCharCode(65+i)}. ${esc(option)}</div>`

                    ).join("")}

                   </div>`

                : ""}

            ${group.questions.map(q =>

                renderQuestion(q,group)

            ).join("")}

        </section>

    `;

}


// ==========================================
// INDIVIDUAL QUESTIONS
// ==========================================

function renderQuestion(q, group) {

    const value = state.answers[q.number];

    const locked = isChecked();

    const result = state.results[state.currentPart]

        ?.details?.find(r => r.number === q.number);

    const answerClass = locked && result

        ? result.correct === result.total

            ? "correct"

            : "incorrect"

        : "";

    const number = `

        <span class="question-number">

            ${q.number}${q.type === "multi" ? "–" + (q.number+1) : ""}

        </span>

    `;

    if (q.type === "text") {

        return `

            <div class="question-item" id="question-${q.number}">

                ${esc(q.before)}

                ${number}

                <input

                    class="answer-input ${answerClass}"

                    data-answer="${q.number}"

                    value="${esc(value || "")}"

                    aria-label="Answer ${q.number}"

                    maxlength="150"

                    autocomplete="off"

                    autocapitalize="off"

                    spellcheck="false"

                    ${locked ? "disabled" : ""}

                >

                ${esc(q.after || "")}

            </div>

        `;

    }

    if (q.type === "matching") {

        return `

            <div class="question-item" id="question-${q.number}">

                ${number}

                ${esc(q.question)}

                <select class="answer-input ${answerClass}"

                    data-answer="${q.number}"

                    aria-label="Answer ${q.number}"

                    ${locked ? "disabled" : ""}>

                    <option value="">Select</option>

                    ${group.options.map((_, i) => {

                        const letter = String.fromCharCode(65+i);

                        return `<option value="${letter}"

                            ${value === letter ? "selected" : ""}>

                            ${letter}

                        </option>`;

                    }).join("")}

                </select>

            </div>

        `;

    }

    return `

        <div class="question-item" id="question-${q.number}">

            <strong>${number} ${esc(q.question)}</strong>

            ${q.options.map((option,i) => {

                const letter = String.fromCharCode(65+i);

                const selected = q.type === "multi"

                    ? (value || []).includes(letter)

                    : value === letter;

                return `

                    <label class="option">

                        <input

                            type="${q.type === "multi" ? "checkbox" : "radio"}"

                            name="answer-${q.number}"

                            data-answer="${q.number}"

                            data-type="${q.type}"

                            value="${letter}"

                            ${selected ? "checked" : ""}

                            ${locked ? "disabled" : ""}

                        >

                        ${letter}. ${esc(option)}

                    </label>

                `;

            }).join("")}

        </div>

    `;

}


// ==========================================
// ANSWER EVENTS
// ==========================================

function bindQuestions() {

    document.querySelectorAll("[data-answer]")

        .forEach(input => {

            const update = () => {

                if (isChecked()) return;

                const number = Number(input.dataset.answer);

                if (input.dataset.type === "multi") {

                    const selected = [

                        ...document.querySelectorAll(

                            `[data-answer="${number}"]:checked`

                        )

                    ].map(item => item.value);

                    if (selected.length > 2) {

                        input.checked = false;

                        alert("Choose a maximum of TWO answers.");

                        return;

                    }

                    state.answers[number] = selected;

                } else {

                    state.answers[number] = input.value;

                }

                renderNavigation();

                persist();

            };

            if (input.type === "text") {

                input.oninput = update;

            } else {

                input.onchange = update;

            }

        });

}


// ==========================================
// QUESTION NAVIGATION
// ==========================================

function renderNavigation() {

    const part = getPart();

    $("answeredCounter").textContent =

        countAnswered(part) + " / 10 answered";

    document.querySelectorAll("[data-part]")

        .forEach(button => {

            const index = Number(button.dataset.part);

            button.classList.toggle(

                "active", index === state.currentPart

            );

            button.classList.toggle(

                "completed", state.checkedParts.includes(index)

            );

        });

    const questions = allQuestions(part);

    $("questionNumbers").innerHTML = Array.from(

        {length: 10}, (_,i) => {

            const n = part.startQuestion + i;

            const q = questions.find(q =>

                n === q.number ||

                (q.type === "multi" && n === q.number + 1)

            );

            const value = state.answers[q?.number];

            const answered = Array.isArray(value)

                ? value.length > n - q.number

                : hasAnswer(value);

            return `

                <button class="question-button

                    ${answered ? "answered" : ""}"

                    data-jump="${q?.number || n}">

                    ${n}

                </button>

            `;

        }

    ).join("");

    document.querySelectorAll("[data-jump]")

        .forEach(button => {

            button.onclick = () => {

                const target = $("question-" + button.dataset.jump);

                target?.scrollIntoView({

                    behavior: "smooth",

                    block: "center"

                });

            };

        });

}


// ==========================================
// CHECK ANSWERS
// ==========================================

async function checkPart() {

    if (isChecked()) return;

    const part = getPart();

    if (countAnswered(part) < 10) {

        if (!confirm(

            "Some questions are unanswered. Check this part anyway?"

        )) return;

    }

    const details = [];

    const analysisResults = [];

    for (const group of part.groups) {

        for (const q of group.questions) {

            const metadata = part.analysis[q.number] || {};

            const value = state.answers[q.number];

            if (q.type === "multi") {

                const result = gradeMultipleSelect(

                    value || [], q.answers, 2

                );

                details.push({

                    number: q.number,

                    total: 2,

                    correct: result.correct,

                    incorrect: result.incorrect,

                    unanswered: result.unanswered,

                    studentAnswer: result.selected.join(", "),

                    correctAnswer: result.expected.join(", "),

                    explanation: metadata.explanation || "",

                    errorType: result.correct === 2

                        ? "None"

                        : "Multiple-answer selection"

                });

                for (let i = 0; i < result.incorrect; i++) {

                    analysisResults.push({

                        correct: false,

                        errorType: "Incorrect selection",

                        skill: metadata.skill || "Multiple-answer listening"

                    });

                }

                for (let i = 0; i < result.unanswered; i++) {

                    analysisResults.push({

                        correct: false,

                        errorType: "Unanswered",

                        skill: metadata.skill || "Multiple-answer listening"

                    });

                }

            } else {

                const result = analyseAnswer({

                    studentAnswer: value,

                    acceptedAnswers: q.answers,

                    type: q.type === "text"

                        ? "note-completion"

                        : q.type === "choice"

                            ? "multiple-choice"

                            : "matching",

                    rules: {

                        wordLimit: group.wordLimit,

                        allowNumber: group.allowNumber

                    },

                    skill: metadata.skill,

                    explanation: metadata.explanation

                });

                analysisResults.push(result);

                details.push({

                    ...result,

                    number: q.number,

                    total: 1,

                    correct: result.correct ? 1 : 0,

                    incorrect:

                        !result.correct && hasAnswer(value) ? 1 : 0,

                    unanswered:

                        hasAnswer(value) ? 0 : 1

                });

            }

        }

    }

    const report = {

        correct: details.reduce((n,r) => n+r.correct,0),

        incorrect: details.reduce((n,r) => n+r.incorrect,0),

        unanswered: details.reduce((n,r) => n+r.unanswered,0),

        details,

        analysis: buildRecommendations(analysisResults),

        checkedAt: new Date().toISOString()

    };

    state.results[state.currentPart] = report;

    state.checkedParts.push(state.currentPart);

    pauseAudio();

    renderPart();

    await persist();

    $("partFeedback").scrollIntoView({

        behavior: "smooth"

    });

}


// ==========================================
// PART FEEDBACK
// ==========================================

function renderFeedback(report) {

    if (!report) return "";

    return `

        <div class="result-card">

            <h2>Part ${state.currentPart+1} Results</h2>

            <div class="result-score">

                ${report.correct}/10

            </div>

            <div class="result-metrics">

                <div class="metric">

                    <strong>${report.correct}</strong>

                    <span>Correct</span>

                </div>

                <div class="metric">

                    <strong>${report.incorrect}</strong>

                    <span>Incorrect</span>

                </div>

                <div class="metric">

                    <strong>${report.unanswered}</strong>

                    <span>Unanswered</span>

                </div>

            </div>

            <h3>Answer Review</h3>

            ${report.details.map(r => `

                <div class="${r.correct === r.total

                    ? "feedback-box" : "error-item"}">

                    <strong>

                        Question ${r.number}${r.total===2?"–"+(r.number+1):""}

                        · ${r.correct}/${r.total}

                    </strong>

                    <p>Your answer:

                        ${esc(r.studentAnswer || "Not answered")}

                    </p>

                    <p class="correct-text">

                        Correct answer: ${esc(r.correctAnswer)}

                    </p>

                    ${r.correct !== r.total ? `

                        <p>Error: ${esc(r.errorType)}</p>

                        <p>${esc(r.correction || "")}</p>

                    ` : ""}

                    <p>${esc(r.explanation || "")}</p>

                </div>

            `).join("")}

            <div class="feedback-box">

                <h3>Recommended Practice</h3>

                ${report.analysis.recommendations.map(text =>

                    `<p>• ${esc(text)}</p>`

                ).join("") || "Well done. Continue practising."}

            </div>

        </div>

    `;

}


// ==========================================
// OVERALL RESULTS
// ==========================================

function showOverallResults() {

    if (state.checkedParts.length !== 4) return;

    const results = Object.values(state.results);

    const score = results.reduce(

        (total, report) => total + report.correct, 0

    );

    const band = estimateBand(score);

    $("partFeedback").innerHTML = `

        <div class="result-card">

            <h2>Overall Listening Results</h2>

            <div class="result-score">${score}/40</div>

            <h2>Estimated Band: ${band ?? "Not estimated"}</h2>

            <p class="muted">

                This is an approximate practice band score.

            </p>

            ${currentTest.parts.map((part,i) => `

                <p>

                    <strong>Part ${i+1}</strong>

                    · ${state.results[i].correct}/10

                </p>

                <div class="progress-track">

                    <div class="progress-fill"

                        style="width:${state.results[i].correct*10}%">

                    </div>

                </div>

            `).join("")}

            <h3>Personalised Recommendations</h3>

            ${[...new Set(results.flatMap(r =>

                r.analysis.recommendations

            ))].map(text => `<p>• ${esc(text)}</p>`).join("")}

        </div>

    `;

    $("partFeedback").scrollIntoView({

        behavior: "smooth"

    });

}


// ==========================================
// ATTEMPT HISTORY
// ==========================================

async function archiveAttempt() {

    if (teacherPreview) return true;

    const snapshot = clone(state);

    const score = Object.values(snapshot.results)

        .reduce((n,r) => n+r.correct,0);

    await saveProgress({

        module: "listening-history",

        activity: currentTest.id + "__" + snapshot.attemptId,

        title: currentTest.title,

        currentIndex: 39,

        totalItems: 40,

        completedItems: snapshot.answeredCount,

        status: snapshot.checkedParts.length === 4

            ? "completed" : "in-progress",

        state: {

            ...snapshot,

            score,

            archivedAt: new Date().toISOString()

        }

    });

    return true;

}


async function retryPart() {

    if (!isChecked()) return;

    if (!confirm(

        "Start a new attempt for this part? Your previous checked results will be archived."

    )) return;

    $("retryPart").disabled = true;

    try {

        const saved = await persist();

        if (!saved) {

            throw new Error("Save failed. Try again before resetting.");

        }

        await archiveAttempt();

        const part = getPart();

        allQuestions(part).forEach(q => {

            delete state.answers[q.number];

        });

        delete state.results[state.currentPart];

        state.checkedParts = state.checkedParts.filter(

            index => index !== state.currentPart

        );

        state.attemptId = crypto.randomUUID();

        renderPart();

        await persist();

    } catch (error) {

        alert(error.message);

    } finally {

        $("retryPart").disabled = false;

    }

}


function renderHistory() {

    const history = records.filter(record =>

        record.module === "listening-history" ||

        (

            record.module === "listening" &&

            record.state?.checkedParts?.length === 4

        )

    );

    $("attemptHistory").innerHTML = history.map(record => {

        const report = record.state || {};

        const results = Object.values(report.results || {});

        const score = results.reduce(

            (n,r) => n+r.correct,0

        );

        return `

            <div class="test-card">

                <strong>${esc(record.title)}</strong>

                <p>

                    ${score}/${results.length*10}

                    · ${results.length}/4 parts checked

                </p>

            </div>

        `;

    }).join("") ||

    '<div class="empty-message">No checked attempts yet.</div>';

}


// ==========================================
// YOUTUBE AUDIO
// ==========================================

async function loadAudio() {

    if (audioLoaded) return;

    try {

        await createAudioPlayer({

            videoId: currentTest.youtubeId,

            onReady() {

                audioLoaded = true;

                [

                    "playPauseAudio",

                    "rewindAudio",

                    "forwardAudio",

                    "playbackSpeed"

                ].forEach(id => $(id).disabled = false);

            },

            onTimeUpdate(time) {

                $("audioTime").textContent =

                    formatAudioTime(time);

            },

            onError(error) {

                status("YouTube playback error: "+error, "#ffc3c3");

            }

        });

    } catch (error) {

        status(error.message, "#ffc3c3");

    }

}


// ==========================================
// BUTTONS
// ==========================================

function bindControls() {

    $("playPauseAudio").onclick = toggleAudio;

    $("rewindAudio").onclick = () => seekAudio(-10);

    $("forwardAudio").onclick = () => seekAudio(10);

    $("playbackSpeed").onchange = event => {

        if (!setAudioSpeed(Number(event.target.value))) {

            alert("This playback speed is unavailable.");

        }

    };

    document.querySelectorAll("[data-part]")

        .forEach(button => {

            button.onclick = () => {

                if (!state) return;

                state.currentPart = Number(button.dataset.part);

                renderPart();

                persist();

            };

        });

    $("checkAnswers").onclick = checkPart;

    $("retryPart").onclick = retryPart;

    $("nextPart").onclick = () => {

        if (state.currentPart < 3) {

            state.currentPart++;

            renderPart();

            persist();

        }

    };

    $("overallResultsButton").onclick = showOverallResults;

    $("studentNotes").oninput = event => {

        state.notes[state.currentPart] = event.target.value;

        clearTimeout(notesTimer);

        notesTimer = setTimeout(() => {

            notesTimer = null;

            persist();

        }, 500);

    };

    $("copyTranscript").onclick = async () => {

        if (!isChecked()) return;

        await navigator.clipboard.writeText(

            getPart().transcript || ""

        );

    };

    $("homeButton").onclick = async () => {

        clearTimeout(notesTimer);

        notesTimer = null;

        const saved = await persist();

        if (!saved) {

            alert("Progress could not be saved.");

            return;

        }

        destroyAudioPlayer();

        audioLoaded = false;

        $("testWorkspace").hidden = true;

        $("listeningHome").hidden = false;

        if (!teacherPreview) {

            records = await getListeningProgress();

        }

        renderHome();

    };

}


window.addEventListener("beforeunload", event => {

    if (pending || notesTimer !== null || saveError) {

        event.preventDefault();

        event.returnValue = "";

    }

});
