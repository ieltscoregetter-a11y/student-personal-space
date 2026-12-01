
import { auth, db } from "./firebase-config.js";

import { speakingEpisodes }
from "./speaking-data.js";

import {
    doc,
    getDoc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const TEACHER_UID =
    "KeJvbOCSSMf3XuzNh2gs4uNnGUR2";

const defaultTranscripts = {

    "episode-01": `What's this thing about walking? Did, did Colin teach you walking? Or did you teach Colin walking?

No, it was, and he's given me permission to say this. I was sat in the, in my dressing room one day, and there was just a knock at the door, and it was Colin, and I said, “What?” And he said, “Can you come out into the corridor, please?”

So, I said, “Okay.” Went out into, into the corridor, and he said, “Watch.” And, he just walked up the corridor, and he turned around at the end and went, “Right?” And, I said, “Uh huh.”

And, then he said, “Now, watch this.” Right, and he walked back down, but he walked round the corner. And, he came back around the corner, and he went, “You see what I mean?”

I said, “No, what am I-, what's happened?” And, he said, “I struggle with corners.”

[Audience Laughing]

I said, I said, “Hold on, do it again.” So, he did-, so he did it again... And, he went around the corner and I said, “Yeah, I see what you mean.”

And, he said, he struggles with walking purposefully round a corner. So, and I am someone who I think, I have, I think I have quite a strange walk.

So, Colin and I were sort of, kindred spirits in that, where, because I've got a very rolly walk, I've been told.

- Oh, really?

Yeah, we can get into that, but I think...

[Audience Laughing]

But he-, his solution... His solution, is that he walks, to a point. Stop. Cut. Tape roll... And, then he walks that way. That's his solution.

So, he can’t turn a corner?

He doesn't like to turn corners. So, when, in the thing that we were making in Berlin, whenever Colin and I had to turn a corner, I would do the chivalrous thing and I would give, Colin, the inside.

[Audience Laughing]

So, I would come on the outside. I would-, I would bear the brunt of the corner for Colin, because, he's an Oscar winner and he deserves it.

And, what is it, his hips? What is it? What, what goes wrong?

I don't know, you have to ask him. I don't know if it's a- it's, it's, it’s just, he specifically said “Purposefully”.

So, I don't know. But, it was, it was just one of those, bizarre moments. It was just sort of two Darcy's, showing each other, how they walk.`

};

const categories = {

    vocabulary: {
        label: "Vocabulary",
        color: "#ffe5a0"
    },

    idiom: {
        label: "Idioms & Expressions",
        color: "#d9ceff"
    },

    grammar: {
        label: "Grammar",
        color: "#d2efdf"
    },

    phrasal: {
        label: "Phrasal Verbs",
        color: "#ffdac9"
    },

    natural: {
        label: "Natural English",
        color: "#cce4ff"
    }

};

const $ = id => document.getElementById(id);

let activeUser = null;

let teacherMode = false;

let accountVersion = 0;

let currentPanel = null;

let saving = false;


// STYLES

const style = document.createElement("style");

style.textContent = `

.st-transcript-panel {

    background: white;
    border: 1px solid #e1e6ef;
    border-radius: 17px;
    padding: 24px;
    margin: 24px 0;
    color: #24334c;

}

.st-transcript-panel h2 {

    color: #17263f;
    margin: 0 0 12px;

}

.st-muted {

    font-size: 13px;
    color: #718096;
    line-height: 1.8;

}

.st-row {

    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    margin: 15px 0;

}

.st-button {

    border: 0;
    padding: 11px 16px;
    border-radius: 9px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;

}

.st-primary {

    background: #7052d5;
    color: white;

}

.st-secondary {

    background: #edf0f8;
    color: #24334c;

}

.st-success {

    background: #16835b;
    color: white;

}

.st-danger {

    background: #fce4e6;
    color: #b33243;

}

.st-button:disabled {

    opacity: .5;
    cursor: not-allowed;

}

.st-legend {

    font-size: 11px;
    padding: 6px 10px;
    border-radius: 7px;
    color: #24334c;

}

.st-reader {

    background: #fafbfe;
    border: 1px solid #e0e5ef;
    border-radius: 13px;
    padding: 24px;
    font-size: 16px;
    line-height: 2.2;
    max-height: 500px;
    overflow-y: auto;
    white-space: pre-wrap;
    overflow-wrap: anywhere;

}

.st-mark {

    color: #24334c;
    padding: 3px 5px;
    border-radius: 4px;
    cursor: pointer;
    font-weight: 600;

}

.st-mark:hover {

    outline: 2px solid #7052d5;

}

.st-explanation {

    margin: 18px 0;
    padding: 22px;
    border: 1px solid #e1e6ef;
    border-radius: 13px;
    background: #f8f6ff;
    line-height: 1.9;

}

.st-editor {

    background: #f5f6fa;
    border-radius: 14px;
    padding: 20px;
    margin: 18px 0;

}

.st-editor textarea,
.st-editor input,
.st-editor select {

    width: 100%;
    box-sizing: border-box;
    padding: 13px;
    margin: 8px 0 15px;
    background: white;
    border: 1px solid #dce2ec;
    border-radius: 9px;
    color: #24334c;
    font: inherit;

}

.st-editor textarea {

    min-height: 100px;
    line-height: 1.8;
    resize: vertical;

}

#stTranscriptInput {

    min-height: 300px;

}

.st-editor label {

    display: block;
    font-size: 13px;
    font-weight: 600;

}

.st-status {

    font-size: 13px;
    white-space: pre-wrap;
    padding: 12px;
    color: #573bb5;

}

.st-note-card {

    background: white;
    border: 1px solid #e0e5ef;
    border-radius: 11px;
    padding: 16px;
    margin: 10px 0;

}

.st-video-wrapper.st-sticky {

    position: sticky;
    top: 8px;
    z-index: 5;
    background: white;
    padding: 8px;
    border-radius: 14px;
    box-shadow: 0 6px 25px #17263f20;

}

.st-video-wrapper.st-sticky iframe {

    max-height: 34vh;

}

.st-video-wrapper iframe {

    display: block;
    width: 100%;

}

.st-transcript-panel [hidden] {

    display: none !important;

}

@media(max-width:650px) {

    .st-transcript-panel {

        padding: 14px;

    }

    .st-reader {

        padding: 16px;
        font-size: 15px;

    }

    .st-video-wrapper.st-sticky iframe {

        max-height: 28vh;

    }

}

`;

document.head.appendChild(style);


// ACCOUNT VERIFICATION

onAuthStateChanged(auth, async user => {

    const version = ++accountVersion;

    activeUser = null;

    teacherMode = false;

    currentPanel?.remove();

    currentPanel = null;

    if (!user) return;

    try {

        await user.reload();

        const snapshot = await getDoc(
            doc(db,"users",user.uid)
        );

        if (
            version !== accountVersion ||
            auth.currentUser?.uid !== user.uid ||
            !snapshot.exists()
        ) return;

        const profile = snapshot.data();

        const teacher =

            user.uid === TEACHER_UID &&

            profile.role === "teacher" &&

            profile.status === "active";

        const student =

            profile.role === "student" &&

            profile.status === "active" &&

            user.emailVerified;

        if (!teacher && !student) return;

        activeUser = user;

        teacherMode = teacher;

        attachTranscript();

    } catch(error) {

        console.error(
            "Transcript access:",
            error
        );

    }

});


// SAFE TEXT HELPERS

function escapeHTML(value = "") {

    return String(value)

        .replaceAll("&","&amp;")

        .replaceAll("<","&lt;")

        .replaceAll(">","&gt;")

        .replaceAll('"',"&quot;")

        .replaceAll("'","&#39;");

}

function createElement(tag,text,className) {

    const element =
        document.createElement(tag);

    if (text !== undefined) {

        element.textContent = text;

    }

    if (className) {

        element.className = className;

    }

    return element;

}


// DEFAULT LANGUAGE NOTES

function initialAnnotations(episode,text) {

    const items = [

        ["given me permission",
         "vocabulary",
         "Give someone permission"],

        ["dressing room",
         "vocabulary",
         "Dressing room"],

        ["knock at the door",
         "vocabulary",
         "A knock at the door"],

        ["turned around",
         "phrasal",
         "Turn around"],

        ["You see what I mean?",
         "natural",
         "You see what I mean?"],

        ["struggle with",
         "vocabulary",
         "Struggle with"],

        ["Hold on",
         "phrasal",
         "Hold on"],

        ["purposefully",
         "vocabulary",
         "Purposefully"],

        ["kindred spirits",
         "idiom",
         "Kindred spirits"],

        ["I've been told",
         "grammar",
         "I've been told"],

        ["get into that",
         "natural",
         "Get into that"],

        ["chivalrous",
         "vocabulary",
         "Chivalrous"],

        ["bear the brunt",
         "idiom",
         "Bear the brunt"],

        ["specifically",
         "vocabulary",
         "Specifically"],

        ["bizarre",
         "vocabulary",
         "Bizarre"],

        ["sort of",
         "natural",
         "Sort of"]

    ];

    if (episode.id !== "episode-01") {

        return [];

    }

    return items.flatMap(item => {

        const start = text.toLowerCase()
            .indexOf(item[0].toLowerCase());

        if (start < 0) return [];

        const card = episode.flashcards.find(

            entry =>

                entry.word.toLowerCase() ===
                item[2].toLowerCase()

        );

        if (!card) return [];

        return [{

            id: "default-" + start,

            start,

            end: start + item[0].length,

            phrase: text.slice(
                start,start + item[0].length
            ),

            category: item[1],

            explanation: card.meaningAZ,

            example: card.example,

            exampleAZ: card.exampleAZ

        }];

    });

}


// ATTACH TO VIDEO

function attachTranscript() {

    if (!activeUser) return;

    const stage = $("lessonContent");

    if (!stage) return;

    const iframe =
        stage.querySelector("iframe.video-frame");

    if (!iframe) return;

    if (stage.querySelector(".st-transcript-panel")) {

        return;

    }

    let videoId;

    try {

        videoId = new URL(iframe.src)
            .pathname.split("/").pop();

    } catch {

        return;

    }

    const episode = speakingEpisodes.find(

        item => item.videoId === videoId

    );

    if (!episode) return;

    const wrapper =
        createElement("div",undefined,"st-video-wrapper");

    iframe.before(wrapper);

    wrapper.appendChild(iframe);

    const panel =
        createElement("section",undefined,"st-transcript-panel");

    panel.dataset.episode = episode.id;

    wrapper.after(panel);

    currentPanel = panel;

    loadTranscript(episode,panel,wrapper);

}


// LOAD FROM FIREBASE

async function loadTranscript(
    episode,
    panel,
    wrapper
) {

    const version = accountVersion;

    panel.textContent = "Loading transcript...";

    try {

        const snapshot = await getDoc(

            doc(db,"speakingTranscripts",episode.id)

        );

        if (

            !panel.isConnected ||

            version !== accountVersion

        ) return;

        const initialText =
            defaultTranscripts[episode.id] || "";

        const data = snapshot.exists()

            ? snapshot.data()

            : {

                text: initialText,

                annotations: initialAnnotations(
                    episode,initialText
                )

            };

        renderTranscript(

            episode,
            panel,
            wrapper,

            typeof data.text === "string"
                ? data.text : "",

            Array.isArray(data.annotations)
                ? data.annotations : []

        );

    } catch(error) {

        if (panel.isConnected) {

            panel.textContent =
                "Unable to load transcript: "
                + error.message;

        }

    }

}


// MAIN TRANSCRIPT INTERFACE

function renderTranscript(
    episode,
    panel,
    wrapper,
    initialText,
    initialNotes
) {

    let text = initialText;

    let notes = [...initialNotes];

    let selectedRange = null;

    let selectedNoteId = null;

    let editorVisible = false;

    panel.innerHTML = `

        <h2>Interactive Transcript</h2>

        <p class="st-muted">

            Watch the interview and explore
            highlighted language in context.

            <br>

            Videonu izləyin və rənglənmiş
            ifadələrin üzərinə basaraq
            izahlarını oxuyun.

        </p>

        <div class="st-row">

            <button id="stSticky"
                    class="st-button st-secondary">

                📌 Keep Video Visible

            </button>

            ${teacherMode ? `

                <button id="stEdit"
                        class="st-button st-primary">

                    ✏️ Edit Transcript & Notes

                </button>

            ` : ""}

        </div>

        <div class="st-row">

            ${Object.values(categories).map(c=>`

                <span class="st-legend"
                      style="background:${c.color}">

                    ${c.label}

                </span>

            `).join("")}

        </div>

        <div id="stReader"
             class="st-reader">
        </div>

        <div id="stExplanation"
             class="st-explanation"
             hidden>
        </div>

        ${teacherMode ? `

            <div id="stEditor"
                 class="st-editor"
                 hidden>

                <h3>Teacher Transcript Editor</h3>

                <p class="st-muted">

                    Transkriptdə istədiyiniz ifadəni
                    siçanla seçin.

                    Sonra Capture Selection
                    düyməsini basın.

                </p>

                <label>Full Interview Transcript</label>

                <textarea id="stTranscriptInput"
                          maxlength="60000">
                </textarea>

                <div class="st-row">

                    <button id="stCapture"
                            class="st-button st-primary">

                        Highlight Selection

                    </button>

                    <button id="stApplyText"
                            class="st-button st-secondary">

                        Apply Transcript Changes

                    </button>

                </div>

                <label>Selected Expression</label>

                <input id="stSelectedPhrase"
                       readonly>

                <label>Highlight Category</label>

                <select id="stCategory">

                    ${Object.entries(categories).map(

                        ([key,value])=>`

                            <option value="${key}">

                                ${value.label}

                            </option>

                        `

                    ).join("")}

                </select>

                <label>Explanation in Azerbaijani</label>

                <textarea id="stNote"
                          maxlength="3000"
                          placeholder="İfadənin mənasını və istifadə qaydasını izah edin...">
                </textarea>

                <label>New English Example</label>

                <textarea id="stExample"
                          maxlength="1500"
                          placeholder="Write a new example...">
                </textarea>

                <label>Azerbaijani Translation</label>

                <textarea id="stExampleAZ"
                          maxlength="1500"
                          placeholder="Nümunə cümləsinin tərcüməsi...">
                </textarea>

                <div class="st-row">

                    <button id="stAddNote"
                            class="st-button st-primary">

                        + Add Highlight

                    </button>

                    <button id="stCancelEdit"
                            class="st-button st-secondary">

                        Clear Selection

                    </button>

                </div>

                <h3>Highlighted Expressions</h3>

                <div id="stNotesList"></div>

                <div class="st-row">

                    <button id="stPublish"
                            class="st-button st-success">

                        ✓ Save & Publish to Students

                    </button>

                </div>

                <p id="stStatus"
                   class="st-status"
                   role="status">
                </p>

            </div>

        ` : ""}

    `;

    function renderReader() {

        const reader = panel.querySelector("#stReader");

        reader.replaceChildren();

        if (!text.trim()) {

            reader.textContent =

                "No transcript available for this episode.";

            return;

        }

        const validNotes = notes.filter(note =>

            Number.isInteger(note.start) &&

            Number.isInteger(note.end) &&

            note.start >= 0 &&

            note.end <= text.length &&

            note.start < note.end &&

            text.slice(note.start,note.end)
                === note.phrase

        ).sort((a,b)=>a.start-b.start);

        let position = 0;

        validNotes.forEach(note => {

            if (note.start < position) return;

            reader.appendChild(

                document.createTextNode(

                    text.slice(position,note.start)

                )

            );

            const mark = createElement(

                "mark",
                note.phrase,
                "st-mark"

            );

            mark.style.background =

                categories[note.category]?.color

                || "#ffe5a0";

            mark.tabIndex = 0;

            mark.setAttribute("role","button");

            mark.onclick = () => showExplanation(note);

            mark.onkeydown = event => {

                if (

                    event.key === "Enter" ||

                    event.key === " "

                ) {

                    event.preventDefault();

                    showExplanation(note);

                }

            };

            reader.appendChild(mark);

            position = note.end;

        });

        reader.appendChild(

            document.createTextNode(

                text.slice(position)

            )

        );

    }


    function showExplanation(note) {

        const box = panel.querySelector(
            "#stExplanation"
        );

        box.hidden = false;

        box.replaceChildren();

        box.appendChild(

            createElement("h3",note.phrase)

        );

        box.appendChild(

            createElement(
                "p",
                categories[note.category]?.label
                || "Language Note",
                "st-muted"
            )

        );

        box.appendChild(

            createElement(
                "strong",
                "Azərbaycan dilində izah"
            )

        );

        box.appendChild(

            createElement("p",note.explanation)

        );

        if (note.example) {

            box.appendChild(

                createElement("strong","New Context")

            );

            box.appendChild(

                createElement("p",note.example)

            );

        }

        if (note.exampleAZ) {

            box.appendChild(

                createElement(
                    "p",
                    note.exampleAZ,
                    "st-muted"
                )

            );

        }

        if (teacherMode && editorVisible) {

            const edit = createElement(

                "button",
                "Edit This Explanation",
                "st-button st-secondary"

            );

            edit.onclick = () => editNote(note.id);

            box.appendChild(edit);

        }

    }


    panel.querySelector("#stSticky").onclick = () => {

        const enabled = wrapper.classList.toggle(
            "st-sticky"
        );

        panel.querySelector("#stSticky").textContent =

            enabled

            ? "Unpin Video"

            : "📌 Keep Video Visible";

    };


    renderReader();


    // STUDENT READ-ONLY MODE

    if (!teacherMode) return;


    const input = panel.querySelector(
        "#stTranscriptInput"
    );

    const editor = panel.querySelector(
        "#stEditor"
    );

    input.value = text;


    function status(message) {

        panel.querySelector("#stStatus").textContent =
            message;

    }


    panel.querySelector("#stEdit").onclick = () => {

        editorVisible = !editorVisible;

        editor.hidden = !editorVisible;

    };


    // PRESERVE TEXT SELECTION

    function captureRange() {

        if (
            input.selectionEnd >
            input.selectionStart
        ) {

            selectedRange = {

                start: input.selectionStart,

                end: input.selectionEnd,

                phrase: input.value.slice(

                    input.selectionStart,

                    input.selectionEnd

                )

            };

        }

    }

    input.addEventListener(
        "select",
        captureRange
    );

    input.addEventListener(
        "mouseup",
        captureRange
    );

    input.addEventListener(
        "keyup",
        captureRange
    );


    function applyTranscriptChanges() {

        const nextText = input.value;

        if (nextText === text) return true;

        if (

            notes.length &&

            !confirm(

                "Changing the transcript will clear existing highlights. Continue?"

            )

        ) return false;

        text = nextText;

        notes = [];

        selectedRange = null;

        clearSelection();

        renderReader();

        renderNotes();

        status(

            "Transcript updated. Save & Publish to keep your changes."

        );

        return true;

    }


    panel.querySelector("#stApplyText").onclick =
        applyTranscriptChanges;


    panel.querySelector("#stCapture").onclick = () => {

        const start = input.selectionStart;

        const end = input.selectionEnd;

        if (end <= start) {

            status("Select an expression in the transcript first.");

            return;

        }

        if (
            input.value !== text &&
            !applyTranscriptChanges()
        ) return;

        selectedNoteId = null;

        selectedRange = {

            start,

            end,

            phrase: text.slice(start,end)

        };

        if (!selectedRange.phrase.trim()) {

            status("Please select actual words.");

            return;

        }

        panel.querySelector(
            "#stSelectedPhrase"
        ).value = selectedRange.phrase;

        panel.querySelector("#stNote").value = "";

        panel.querySelector("#stExample").value = "";

        panel.querySelector("#stExampleAZ").value = "";

        panel.querySelector("#stAddNote").textContent =

            "+ Add Highlight";

        status(

            "Expression selected. Choose a colour and add your explanation."

        );

    };


    // ADD OR UPDATE HIGHLIGHT

    panel.querySelector("#stAddNote").onclick = () => {

        if (input.value !== text) {

            status(

                "Apply transcript changes before creating a highlight."

            );

            return;

        }

        if (!selectedRange) {

            status("Select an expression first.");

            return;

        }

        const explanation = panel.querySelector(

            "#stNote"

        ).value.trim();

        if (!explanation) {

            status("Please enter an explanation.");

            return;

        }

        const overlaps = notes.some(note =>

            note.id !== selectedNoteId &&

            selectedRange.start < note.end &&

            selectedRange.end > note.start

        );

        if (overlaps) {

            status(

                "This selection overlaps an existing highlight. Edit or remove that highlight first."

            );

            return;

        }

        const note = {

            id: selectedNoteId ||

                crypto.randomUUID(),

            ...selectedRange,

            category: panel.querySelector(

                "#stCategory"

            ).value,

            explanation,

            example: panel.querySelector(

                "#stExample"

            ).value.trim(),

            exampleAZ: panel.querySelector(

                "#stExampleAZ"

            ).value.trim()

        };

        if (selectedNoteId) {

            notes = notes.map(item =>

                item.id === selectedNoteId

                ? note

                : item

            );

        } else {

            if (notes.length >= 200) {

                status("Maximum 200 highlights per episode.");

                return;

            }

            notes.push(note);

        }

        renderReader();

        renderNotes();

        showExplanation(note);

        clearSelection();

        status(

            "Highlight added. Publish when you are ready."

        );

    };


    function clearSelection() {

        selectedRange = null;

        selectedNoteId = null;

        panel.querySelector(

            "#stSelectedPhrase"

        ).value = "";

        panel.querySelector("#stNote").value = "";

        panel.querySelector("#stExample").value = "";

        panel.querySelector("#stExampleAZ").value = "";

        panel.querySelector("#stAddNote").textContent =

            "+ Add Highlight";

    }


    panel.querySelector("#stCancelEdit").onclick =
        clearSelection;


    // EDIT EXISTING NOTE

    function editNote(id) {

        const note = notes.find(item=>item.id===id);

        if (!note) return;

        selectedNoteId = note.id;

        selectedRange = {

            start:note.start,

            end:note.end,

            phrase:note.phrase

        };

        panel.querySelector(

            "#stSelectedPhrase"

        ).value = note.phrase;

        panel.querySelector(

            "#stCategory"

        ).value = note.category;

        panel.querySelector(

            "#stNote"

        ).value = note.explanation;

        panel.querySelector(

            "#stExample"

        ).value = note.example || "";

        panel.querySelector(

            "#stExampleAZ"

        ).value = note.exampleAZ || "";

        panel.querySelector(

            "#stAddNote"

        ).textContent = "Save Highlight Changes";

        panel.querySelector(

            "#stSelectedPhrase"

        ).scrollIntoView({

            behavior:"smooth",

            block:"center"

        });

    }


    // DISPLAY TEACHER NOTES

    function renderNotes() {

        const list = panel.querySelector(

            "#stNotesList"

        );

        list.replaceChildren();

        notes.forEach(note => {

            const card = createElement(

                "div",
                undefined,
                "st-note-card"

            );

            const phrase = createElement(

                "strong",
                note.phrase

            );

            phrase.style.background =

                categories[note.category]?.color

                || "#ffe5a0";

            card.appendChild(phrase);

            card.appendChild(

                createElement("p",note.explanation)

            );

            const row = createElement(

                "div",
                undefined,
                "st-row"

            );

            const edit = createElement(

                "button",
                "Edit",
                "st-button st-secondary"

            );

            edit.onclick = () => editNote(note.id);

            const remove = createElement(

                "button",
                "Remove Highlight",
                "st-button st-danger"

            );

            remove.onclick = () => {

                if (!confirm("Remove this highlight?")) {

                    return;

                }

                notes = notes.filter(

                    item => item.id !== note.id

                );

                clearSelection();

                renderNotes();

                renderReader();

                panel.querySelector(

                    "#stExplanation"

                ).hidden = true;

                status(

                    "Highlight removed. Publish to save changes."

                );

            };

            row.append(edit,remove);

            card.appendChild(row);

            list.appendChild(card);

        });

    }


    renderNotes();


    // SAVE TO FIREBASE

    panel.querySelector("#stPublish").onclick =
        async () => {

        if (saving) return;

        if (input.value !== text) {

            status(

                "Apply your transcript changes before publishing."

            );

            return;

        }

        const user = auth.currentUser;

        if (!user || user.uid !== TEACHER_UID) {

            status("Teacher access required.");

            return;

        }

        saving = true;

        const button = panel.querySelector(
            "#stPublish"
        );

        button.disabled = true;

        button.textContent = "Publishing...";

        try {

            const profile = await getDoc(

                doc(db,"users",user.uid)

            );

            if (

                auth.currentUser?.uid !== user.uid ||

                !profile.exists() ||

                profile.data().role !== "teacher" ||

                profile.data().status !== "active"

            ) {

                throw new Error("Access denied.");

            }

            await setDoc(

                doc(
                    db,
                    "speakingTranscripts",
                    episode.id
                ),

                {

                    episodeId:episode.id,

                    text,

                    annotations:notes,

                    updatedAt:serverTimestamp(),

                    updatedBy:user.uid

                }

            );

            status(

                "✓ Published successfully. Students can now see your transcript and explanations."

            );

        } catch(error) {

            status(

                "Unable to publish: " + error.message

            );

        } finally {

            saving = false;

            button.disabled = false;

            button.textContent =

                "✓ Save & Publish to Students";

        }

    };

}


// OBSERVE EPISODE NAVIGATION

const lessonContent = $("lessonContent");

if (lessonContent) {

    const observer = new MutationObserver(() => {

        attachTranscript();

    });

    observer.observe(lessonContent,{

        childList:true

    });

    attachTranscript();

}

// =====================================================
// ENABLE TRANSCRIPTS FOR ADDITIONAL EPISODES
// =====================================================

speakingEpisodes.forEach(episode => {

    if (typeof episode.transcript === "string") {

        defaultTranscripts[episode.id] =
            episode.transcript;

    }

});

const originalInitialAnnotations =
    initialAnnotations;

initialAnnotations = function(episode, text) {

    if (episode.id !== "episode-02") {

        return originalInitialAnnotations(
            episode,
            text
        );

    }

    const expressions = [

        ["been born into", "grammar", "Be born into"],

        ["fantasize about", "vocabulary", "Fantasize about"],

        ["grow up", "phrasal", "Grow up"],

        ["kind of", "natural", "Kind of"],

        ["elements of", "vocabulary", "Elements of"],

        ["roughly", "vocabulary", "Roughly"],

        ["wrangle crocodiles", "vocabulary", "Wrangle"],

        ["did want to", "grammar", "I did want to"],

        ["make a good policeman", "natural", "Make a good"],

        ["That'd be the idea", "natural", "That'd be the idea"],

        ["There's a bit more to it than that", "idiom", "There's more to it than that"],

        ["look good in", "natural", "Look good in"],

        ["uniform", "vocabulary", "Uniform"],

        ["catwalk", "vocabulary", "Catwalk"],

        ["went through a phase", "idiom", "Go through a phase"],

        ["came up with", "phrasal", "Come up with"],

        ["didn't go very well", "natural", "It didn't go very well"],

        ["uncool", "vocabulary", "Uncool"],

        ["I never got that good", "natural", "I never got that good"],

        ["Oh, I see", "natural", "Oh, I see"]

    ];

    return expressions.flatMap(item => {

        const start = text.toLowerCase()
            .indexOf(item[0].toLowerCase());

        if (start < 0) {

            return [];

        }

        const card = episode.flashcards.find(

            entry =>

                entry.word.toLowerCase() ===

                item[2].toLowerCase()

        );

        if (!card) {

            return [];

        }

        return [{

            id: "episode-02-note-" + start,

            start: start,

            end: start + item[0].length,

            phrase: text.slice(
                start,
                start + item[0].length
            ),

            category: item[1],

            explanation:

                card.meaningAZ +

                "\n\nUsage: " +

                card.collocation,

            example: card.example,

            exampleAZ: card.exampleAZ

        }];

    });

};
