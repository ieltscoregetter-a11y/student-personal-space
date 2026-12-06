
// ==========================================
// IELTS LISTENING ENGINE
// STUDENT PERSONAL SPACE
// ==========================================

import { listeningTests } from "./listening-data.js";

import {
    saveProgress,
    loadProgress,
    getMyProgress
} from "./progress-manager.js";


// ==========================================
// ANSWER NORMALISATION
// ==========================================

export function normaliseAnswer(value) {

    return String(value ?? "")

        .normalize("NFKC")

        .trim()

        .toLowerCase()

        .replace(/[’‘]/g, "'")

        .replace(/\s+/g, " ");

}


// ==========================================
// SPELLING DISTANCE
// ==========================================

export function spellingDistance(first, second) {

    const a = normaliseAnswer(first);

    const b = normaliseAnswer(second);

    const matrix = Array.from(

        {length: a.length + 1},

        () => Array(b.length + 1).fill(0)

    );

    for (let i = 0; i <= a.length; i++) {

        matrix[i][0] = i;

    }

    for (let j = 0; j <= b.length; j++) {

        matrix[0][j] = j;

    }

    for (let i = 1; i <= a.length; i++) {

        for (let j = 1; j <= b.length; j++) {

            const cost =
                a[i - 1] === b[j - 1] ? 0 : 1;

            matrix[i][j] = Math.min(

                matrix[i - 1][j] + 1,

                matrix[i][j - 1] + 1,

                matrix[i - 1][j - 1] + cost

            );

            if (

                i > 1 && j > 1 &&

                a[i - 1] === b[j - 2] &&

                a[i - 2] === b[j - 1]

            ) {

                matrix[i][j] = Math.min(

                    matrix[i][j],

                    matrix[i - 2][j - 2] + 1

                );

            }

        }

    }

    return matrix[a.length][b.length];

}


// ==========================================
// SINGULAR AND PLURAL DETECTION
// ==========================================

const irregularPlurals = {

    child: "children",

    man: "men",

    woman: "women",

    foot: "feet",

    tooth: "teeth",

    mouse: "mice",

    person: "people",

    goose: "geese",

    ox: "oxen"

};


function pluralForms(word) {

    const forms = new Set();

    if (irregularPlurals[word]) {

        forms.add(irregularPlurals[word]);

        return forms;

    }

    if (/[^aeiou]y$/.test(word)) {

        forms.add(word.slice(0, -1) + "ies");

    } else if (/(s|x|z|ch|sh)$/.test(word)) {

        forms.add(word + "es");

    } else {

        forms.add(word + "s");

    }

    if (word.endsWith("f")) {

        forms.add(word.slice(0, -1) + "ves");

    }

    if (word.endsWith("fe")) {

        forms.add(word.slice(0, -2) + "ves");

    }

    return forms;

}


export function isPluralError(first, second) {

    const a = normaliseAnswer(first);

    const b = normaliseAnswer(second);

    return (

        pluralForms(a).has(b) ||

        pluralForms(b).has(a)

    );

}


// ==========================================
// WORD LIMIT
// ==========================================

export function exceedsWordLimit(answer, rules = {}) {

    if (!Number.isInteger(rules.wordLimit)) {

        return false;

    }

    const tokens = normaliseAnswer(answer)

        .split(/\s+/)

        .filter(Boolean);

    let wordCount = 0;

    let numberCount = 0;

    tokens.forEach(token => {

        if (/^\d+(st|nd|rd|th)?$/.test(token) ||

            /^\d+[.,:\/-]\d+$/.test(token)) {

            numberCount++;

        } else {

            wordCount++;

        }

    });

    if (rules.allowNumber) {

        return (

            wordCount > rules.wordLimit ||

            numberCount > 1

        );

    }

    return (

        wordCount > rules.wordLimit ||

        numberCount > 0

    );

}


// ==========================================
// ANSWER ANALYSIS
// ==========================================

export function analyseAnswer({

    studentAnswer,

    acceptedAnswers = [],

    type = "note-completion",

    rules = {},

    skill = "Listening comprehension",

    explanation = ""

}) {

    const original = String(studentAnswer ?? "");

    const actual = normaliseAnswer(original);

    const accepted = acceptedAnswers

        .map(normaliseAnswer)

        .filter(Boolean);

    const expected = String(acceptedAnswers[0] ?? "");

    const target = normaliseAnswer(expected);

    const result = {

        studentAnswer: original,

        correctAnswer: expected,

        correct: false,

        errorType: "",

        skill,

        explanation,

        correction: ""

    };

    if (!accepted.length) {

        result.errorType = "Not configured";

        result.correction =
            "An answer key has not been configured.";

        return result;

    }

    if (!actual) {

        result.errorType = "Unanswered";

        result.correction =
            "Listen again for the required information.";

        return result;

    }

    if (accepted.includes(actual)) {

        result.correct = true;

        result.errorType = "None";

        result.correction = "Correct answer.";

        return result;

    }

    if (

        type === "multiple-choice" ||

        type === "matching"

    ) {

        result.errorType = "Incorrect selection";

        result.correction =

            "Review the relevant transcript and answer options.";

        return result;

    }

    if (exceedsWordLimit(actual, rules)) {

        result.errorType = "Word limit";

        result.correction =

            "Follow the word and number limit in the instructions.";

        return result;

    }

    if (

        /^[\d\s.,:/-]+$/.test(actual) &&

        /^[\d\s.,:/-]+$/.test(target)

    ) {

        result.errorType = "Number error";

        result.correction =
            "Check the number or time expression.";

        return result;

    }

    if (accepted.some(answer =>

        isPluralError(actual, answer)

    )) {

        result.errorType = "Singular / Plural";

        result.correction =

            `Check the required word form: ${expected}.`;

        return result;

    }

    const distance = Math.min(

        ...accepted.map(answer =>

            spellingDistance(actual, answer)

        )

    );

    const threshold =

        target.length >= 7 ? 2 : 1;

    if (

        target.length >= 4 &&

        distance <= threshold

    ) {

        result.errorType = "Possible spelling error";

        if (actual.length < target.length) {

            result.correction =

                `Check for missing letters: ${expected}.`;

        } else if (actual.length > target.length) {

            result.correction =

                `Check for extra letters: ${expected}.`;

        } else {

            result.correction =

                `Check letter choice and order: ${expected}.`;

        }

        return result;

    }

    result.errorType = "Incorrect answer";

    result.correction =

        `Review the correct answer: ${expected}.`;

    return result;

}


// ==========================================
// MULTIPLE SELECT: ORDER INDEPENDENT
// ==========================================

export function gradeMultipleSelect(

    selected = [],

    accepted = [],

    maxSelections = 2

) {

    const answers = [...new Set(

        selected.map(value =>

            normaliseAnswer(value).toUpperCase()

        ).filter(Boolean)

    )];

    const correctAnswers = [...new Set(

        accepted.map(value =>

            normaliseAnswer(value).toUpperCase()

        )

    )];

    if (answers.length > maxSelections) {

        throw new Error("Too many options selected.");

    }

    const correct = answers.filter(answer =>

        correctAnswers.includes(answer)

    ).length;

    return {

        correct,

        incorrect: answers.length - correct,

        unanswered:

            maxSelections - answers.length,

        total: maxSelections,

        selected: answers,

        expected: correctAnswers,

        missed: correctAnswers.filter(answer =>

            !answers.includes(answer)

        )

    };

}


// ==========================================
// PERSONALISED RECOMMENDATIONS
// ==========================================

export function buildRecommendations(results) {

    const errors = {};

    const weakSkills = {};

    const spellingWords = new Set();

    results.forEach(result => {

        if (result.correct === true) return;

        const error = result.errorType ||

            "Incorrect answer";

        errors[error] =

            (errors[error] || 0) + 1;

        const skill = result.skill ||

            "Listening comprehension";

        weakSkills[skill] =

            (weakSkills[skill] || 0) + 1;

        if (

            error === "Possible spelling error" &&

            result.correctAnswer

        ) {

            spellingWords.add(result.correctAnswer);

        }

    });

    const recommendations = [];

    if (errors["Possible spelling error"]) {

        recommendations.push(

            "Practise the spelling of the words you answered incorrectly."

        );

    }

    if (errors["Singular / Plural"]) {

        recommendations.push(

            "Revise regular and irregular plurals. Listen carefully for word endings."

        );

    }

    if (errors["Word limit"]) {

        recommendations.push(

            "Read the answer-length instructions before listening."

        );

    }

    if (errors["Number error"]) {

        recommendations.push(

            "Practise listening for numbers, dates, prices and times."

        );

    }

    if (errors["Incorrect selection"]) {

        recommendations.push(

            "Review paraphrases and distractors in the transcript."

        );

    }

    if (errors["Unanswered"]) {

        recommendations.push(

            "Practise predicting answers and following the order of questions."

        );

    }

    if (errors["Incorrect answer"]) {

        recommendations.push(

            "Listen again and identify the words that provide the required information."

        );

    }

    if (!recommendations.length && results.length) {

        recommendations.push(

            "Continue practising with another listening exercise."

        );

    }

    return {

        errors,

        weakSkills,

        spellingWords: [...spellingWords],

        recommendations

    };

}


// ==========================================
// ESTIMATED IELTS BAND SCORE
// ==========================================

export function estimateBand(score) {

    if (!Number.isFinite(score) ||

        score < 0 || score > 40) {

        return null;

    }

    const boundaries = [

        [39, 9],

        [37, 8.5],

        [35, 8],

        [32, 7.5],

        [30, 7],

        [26, 6.5],

        [23, 6],

        [18, 5.5],

        [16, 5],

        [13, 4.5],

        [10, 4],

        [8, 3.5],

        [6, 3],

        [4, 2.5],

        [0, 2]

    ];

    // Low scores are not estimated reliably.

    if (score < 4) return null;

    return boundaries.find(

        ([minimum]) => score >= minimum

    )?.[1] ?? null;

}


// ==========================================
// YOUTUBE PLAYER API
// ==========================================

let youtubePromise = null;

let player = null;

let audioTimer = null;

let playerVersion = 0;


function loadYouTubeAPI() {

    if (window.YT?.Player) {

        return Promise.resolve(window.YT);

    }

    if (youtubePromise) return youtubePromise;

    youtubePromise = new Promise((resolve, reject) => {

        const timeout = setTimeout(() => {

            youtubePromise = null;

            reject(new Error("YouTube API loading timed out."));

        }, 15000);

        const previousCallback =

            window.onYouTubeIframeAPIReady;

        window.onYouTubeIframeAPIReady = () => {

            clearTimeout(timeout);

            try {

                previousCallback?.();

            } finally {

                resolve(window.YT);

            }

        };

        if (!document.querySelector(

            'script[src="https://www.youtube.com/iframe_api"]'

        )) {

            const script =

                document.createElement("script");

            script.src =

                "https://www.youtube.com/iframe_api";

            script.async = true;

            script.onerror = () => {

                clearTimeout(timeout);

                script.remove();

                youtubePromise = null;

                reject(new Error("Unable to load YouTube."));

            };

            document.head.appendChild(script);

        }

    });

    return youtubePromise;

}


export function destroyAudioPlayer() {

    playerVersion++;

    clearInterval(audioTimer);

    audioTimer = null;

    if (player) {

        player.destroy?.();

        player = null;

    }

}


export async function createAudioPlayer({

    videoId,

    containerId = "playerContainer",

    startTime = null,

    endTime = null,

    onReady = () => {},

    onTimeUpdate = () => {},

    onError = () => {}

}) {

    destroyAudioPlayer();

    const version = playerVersion;

    const YT = await loadYouTubeAPI();

    if (version !== playerVersion) return;

    const container =

        document.getElementById(containerId);

    if (!container) {

        throw new Error("Audio container not found.");

    }

    container.replaceChildren();

    const frame = document.createElement("div");

    frame.id = "listeningYouTubePlayer";

    frame.style.width = "100%";

    frame.style.height = "100%";

    container.appendChild(frame);

    const playerVars = {

        autoplay: 0,

        controls: 1,

        playsinline: 1,

        rel: 0,

        origin: window.location.origin

    };

    if (Number.isFinite(startTime)) {

        playerVars.start = Math.max(0, startTime);

    }

    if (Number.isFinite(endTime)) {

        playerVars.end = endTime;

    }

    player = new YT.Player(frame.id, {

        width: "100%",

        height: "100%",

        videoId,

        playerVars,

        events: {

            onReady(event) {

                if (version !== playerVersion) return;

                onReady(event.target);

                audioTimer = setInterval(() => {

                    if (!player) return;

                    const time =

                        player.getCurrentTime?.() || 0;

                    onTimeUpdate(time);

                    if (

                        Number.isFinite(endTime) &&

                        time >= endTime

                    ) {

                        player.pauseVideo?.();

                    }

                }, 500);

            },

            onError(event) {

                if (version !== playerVersion) return;

                onError(event.data);

            }

        }

    });

}


export function toggleAudio() {

    if (!player) return;

    if (player.getPlayerState?.() === 1) {

        player.pauseVideo?.();

    } else {

        player.playVideo?.();

    }

}


export function pauseAudio() {

    player?.pauseVideo?.();

}


export function seekAudio(seconds) {

    if (!player?.seekTo) return;

    const current = player.getCurrentTime?.() || 0;

    const duration = player.getDuration?.() || Infinity;

    player.seekTo(

        Math.max(0, Math.min(duration, current + seconds)),

        true

    );

}


export function setAudioSpeed(rate) {

    if (!player?.setPlaybackRate) return false;

    const supported =

        player.getAvailablePlaybackRates?.() || [];

    if (!supported.includes(Number(rate))) {

        return false;

    }

    player.setPlaybackRate(Number(rate));

    return true;

}


export function getAudioTime() {

    return player?.getCurrentTime?.() || 0;

}


export function formatAudioTime(seconds) {

    const value = Math.max(0, Math.floor(seconds || 0));

    const minutes = Math.floor(value / 60);

    const remaining = value % 60;

    return (

        String(minutes).padStart(2, "0") +

        ":" +

        String(remaining).padStart(2, "0")

    );

}


// ==========================================
// LISTENING PROGRESS
// ==========================================

export async function saveListeningProgress(

    test,

    state

) {

    if (!test?.id || !state) {

        throw new Error("Invalid listening progress.");

    }

    const completedItems = Math.min(

        40,

        Math.max(0, Number(state.answeredCount) || 0)

    );

    const currentPart = Math.min(

        3,

        Math.max(0, Math.trunc(state.currentPart || 0))

    );

    const completed =

        Array.isArray(state.checkedParts) &&

        [0, 1, 2, 3].every(part =>

            state.checkedParts.includes(part)

        );

    return saveProgress({

        module: "listening",

        activity: test.id,

        title: test.title,

        currentIndex: currentPart * 10,

        totalItems: 40,

        completedItems: Math.trunc(completedItems),

        status: completed

            ? "completed"

            : "in-progress",

        state

    });

}


export async function loadListeningProgress(testId) {

    return loadProgress(

        "listening",

        testId

    );

}


export async function getListeningProgress() {

    const records = await getMyProgress();

return records.filter(record =>

    record.module === "listening" ||

    record.module === "listening-history"

);

}


// ==========================================
// TEST BANK
// ==========================================

export function getPublishedListeningTests() {

    return listeningTests.filter(test =>

        test.published === true

    );

}


export function getListeningTest(testId) {

    return listeningTests.find(test =>

        test.id === testId

    ) || null;

}
