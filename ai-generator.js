
import { auth, db, ai } from "./firebase-config.js";

import {
    getGenerativeModel,
    Schema
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-ai.js";

import {
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const TEACHER_UID = "KeJvbOCSSMf3XuzNh2gs4uNnGUR2";

const MODEL_NAME = "gemini-3.5-flash-lite";

const $ = id => document.getElementById(id);

const responseSchema = Schema.object({

    properties: {

        title: Schema.string(),

        instructions: Schema.string(),

        questions: Schema.array({

            items: Schema.object({

                properties: {

                    question: Schema.string(),

                    options: Schema.array({
                        items: Schema.string()
                    }),

                    correct: Schema.number(),

                    explanation: Schema.string()

                }

            })

        })

    }

});


const model = getGenerativeModel(ai, {

    model: MODEL_NAME,

    generationConfig: {

        responseMimeType: "application/json",

        responseSchema: responseSchema,

        maxOutputTokens: 8192

    }

});


// AI GENERATOR INTERFACE

function createGenerator() {

    if ($("aiGenerator")) return;

    const testForm = $("testForm");

    if (!testForm) return;

    const panel = document.createElement("div");

    panel.id = "aiGenerator";

    panel.innerHTML = `

    <style>

    #aiGenerator {
        padding: 28px;
        margin-bottom: 24px;
        border-radius: 20px;
        background: linear-gradient(
            135deg,
            #eee5ff,
            #e1efff,
            #e6f8f2
        );
        border: 1px solid #d9d0f4;
    }

    #aiGenerator h2 {
        color: #5134ad;
        margin-bottom: 8px;
    }

    .ai-grid {
        display: grid;
        grid-template-columns:
            repeat(2,minmax(0,1fr));
        gap: 15px;
    }

    #aiGenerate {
        width: 100%;
        padding: 16px;
        border: 0;
        border-radius: 12px;
        background: linear-gradient(
            120deg,#6245ca,#924bdb
        );
        color: white;
        font-size: 16px;
        font-weight: bold;
        cursor: pointer;
        margin-top: 20px;
    }

    #aiStatus {
        display: none;
        padding: 15px;
        background: white;
        border-radius: 10px;
        margin-top: 15px;
        white-space: pre-wrap;
    }

    .ai-caption {
        font-size: 13px;
        color: #6c6590;
        margin-top: 12px;
    }

    @media(max-width:650px) {
        .ai-grid {
            grid-template-columns: 1fr;
        }
    }

    </style>

    <h2>✨ AI Test Generator</h2>

    <p class="muted">
        Create personalised assessments
        with Google Gemini.
    </p>

    <label>Topic or Lesson Content</label>

    <textarea id="aiTopic"
        rows="4"
        maxlength="12000"
        placeholder="e.g. Present Perfect vs Past Simple, Academic Vocabulary, Conditionals">
    </textarea>

    <div class="ai-grid">

        <div>

            <label>English Level</label>

            <select id="aiLevel">
                <option>A1</option>
                <option>A2</option>
                <option selected>B1</option>
                <option>B2</option>
                <option>C1</option>
                <option>C2</option>
            </select>

        </div>

        <div>

            <label>Number of Questions</label>

            <select id="aiCount">
                <option>5</option>
                <option selected>10</option>
                <option>15</option>
                <option>20</option>
                <option>25</option>
                <option>30</option>
            </select>

        </div>

        <div>

            <label>Skill</label>

            <select id="aiSkill">
                <option>Grammar</option>
                <option>Vocabulary</option>
                <option>Reading</option>
                <option>Listening</option>
                <option>IELTS</option>
                <option>EAP</option>
                <option>Mixed Skills</option>
            </select>

        </div>

        <div>

            <label>Difficulty</label>

            <select id="aiDifficulty">
                <option>Easy</option>
                <option>Medium</option>
                <option>Challenging</option>
                <option selected>Mixed</option>
            </select>

        </div>

    </div>

    <label>Additional Instructions</label>

    <textarea id="aiInstructions"
        rows="4"
        maxlength="3000"
        placeholder="Include academic examples, realistic situations, synonyms and explanations.">
    </textarea>

    <button type="button" id="aiGenerate">
        ✨ Generate Test with AI
    </button>

    <div id="aiStatus" role="status"></div>

    <p class="ai-caption">
        Powered by Google Gemini ·
        Review and edit questions before publishing.
        Do not enter personal student information.
    </p>

    `;

    testForm.before(panel);

    $("aiGenerate").onclick = generateTest;

}


function showStatus(message, success = false) {

    const box = $("aiStatus");

    box.style.display = "block";

    box.style.color = success
        ? "#187443"
        : "#5134ad";

    box.textContent = message;

}


// CHECK TEACHER ACCESS

async function checkTeacher() {

    const user = auth.currentUser;

    if (!user || user.uid !== TEACHER_UID) {

        throw new Error("Teacher access is required.");

    }

    const snapshot = await getDoc(
        doc(db, "users", user.uid)
    );

    if (
        !snapshot.exists() ||
        snapshot.data().role !== "teacher" ||
        snapshot.data().status !== "active"
    ) {

        throw new Error("Teacher account is not active.");

    }

}


// VALIDATE AI RESPONSE

function validateTest(data, expectedCount) {

    if (
        typeof data.title !== "string" ||
        !data.title.trim() ||
        typeof data.instructions !== "string" ||
        !Array.isArray(data.questions) ||
        data.questions.length !== expectedCount
    ) {

        throw new Error(
            "The generated test is incomplete. Try again."
        );

    }

    data.questions.forEach((q, index) => {

        if (
            typeof q.question !== "string" ||
            !q.question.trim() ||
            !Array.isArray(q.options) ||
            q.options.length !== 4 ||
            !q.options.every(
                option => typeof option === "string" &&
                option.trim().length > 0
            ) ||
            new Set(
                q.options.map(
                    option => option.trim().toLowerCase()
                )
            ).size !== 4 ||
            !Number.isInteger(q.correct) ||
            q.correct < 0 ||
            q.correct > 3 ||
            typeof q.explanation !== "string"
        ) {

            throw new Error(
                "Invalid question: " + (index + 1)
            );

        }

    });

}


// GENERATE TEST

async function generateTest() {

    const topic = $("aiTopic").value.trim();

    const level = $("aiLevel").value;

    const count = Number($("aiCount").value);

    const skill = $("aiSkill").value;

    const difficulty = $("aiDifficulty").value;

    const instructions =
        $("aiInstructions").value.trim();

    if (!topic) {

        showStatus("Please enter a topic first.");

        return;

    }

    const generateButton = $("aiGenerate");

    const form = $("testForm");

    const publishButton =
        form.querySelector("[type=submit]");

    generateButton.disabled = true;

    publishButton.disabled = true;

    generateButton.textContent =
        "Generating your test...";

    showStatus(
        "Gemini is preparing your questions."
    );

    try {

        await checkTeacher();

        const prompt = `

You are an expert English language teacher,
assessment designer and IELTS/EAP tutor.

Create exactly ${count} multiple-choice questions.

TOPIC:
${topic}

ENGLISH LEVEL:
${level}

SKILL:
${skill}

DIFFICULTY:
${difficulty}

ADDITIONAL INSTRUCTIONS:
${instructions || "No additional requirements."}

REQUIREMENTS:

1. Use clear, natural English.

2. Adapt all questions to the requested level.

3. Each question must contain exactly four
distinct answer options.

4. Only one answer must be correct.

5. Avoid ambiguous questions.

6. Use a mixture of realistic contexts.

7. Do not repeat questions.

8. Provide a short explanation for every
correct answer.

9. The correct answer index must be:
0 for A,
1 for B,
2 for C,
3 for D.

10. Vary the position of correct answers.

11. For reading exercises, include the necessary
reading passage in the question text.

12. For listening exercises, provide a script
for the teacher to review. Do not invent audio URLs.

13. For IELTS and EAP, create original practice
questions rather than copying published tests.

14. Include an appropriate test title
and clear student instructions.

Return the complete test in the requested
JSON response format.

`;

        const result = await model.generateContent(prompt);

        const text = result.response.text();

        const data = JSON.parse(text);

        validateTest(data, count);

        await checkTeacher();

        const existingQuestions = $("questions");

        const hasDraft = [
            ...existingQuestions.querySelectorAll("input,textarea")
        ].some(field => field.value.trim());

        if (
            hasDraft &&
            !confirm(
                "Replace the existing draft questions with the AI-generated test?"
            )
        ) {

            showStatus(
                "Existing draft preserved."
            );

            return;

        }

        form.elements.title.value = data.title;

        const levelField = form.elements.level;

        if (![...levelField.options].some(
            option => option.value === level
        )) {

            levelField.add(new Option(level, level));

        }

        levelField.value = level;

        const skillField = form.elements.skill;

        if (![...skillField.options].some(
            option => option.value === skill
        )) {

            skillField.add(new Option(skill, skill));

        }

        skillField.value = skill;

        form.elements.instructions.value =
            data.instructions;

        existingQuestions.replaceChildren();

        data.questions.forEach(q => {

            $("addQuestionButton").click();

            const box =
                existingQuestions.lastElementChild;

            box.querySelector(".questionText")
                .value = q.question;

            box.querySelector(".optionA")
                .value = q.options[0];

            box.querySelector(".optionB")
                .value = q.options[1];

            box.querySelector(".optionC")
                .value = q.options[2];

            box.querySelector(".optionD")
                .value = q.options[3];

            box.querySelector(".correctAnswer")
                .value = String(q.correct);

            box.querySelector(".explanation")
                .value = q.explanation;

        });

        showStatus(

            "Successfully generated " +
            data.questions.length +
            " questions! Review the test below, " +
            "select a student and click Publish Test.",

            true

        );

        form.scrollIntoView({

            behavior: "smooth",
            block: "start"

        });

    } catch (error) {

        console.error(error);

        showStatus(

            "Unable to generate the test.\n\n" +

            (error.message || "Please try again.")

        );

    } finally {

        generateButton.disabled = false;

        publishButton.disabled = false;

        generateButton.textContent =
            "✨ Generate Test with AI";

    }

}


// INITIALISE FOR TEACHER

onAuthStateChanged(auth, async user => {

    if (!user || user.uid !== TEACHER_UID) {

        $("aiGenerator")?.remove();

        return;

    }

    try {

        await checkTeacher();

        createGenerator();

    } catch (error) {

        console.error(
            "AI Generator access:",
            error
        );

    }

});
