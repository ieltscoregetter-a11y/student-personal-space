
import { auth, db } from "./firebase-config.js";

import { libraryStorage } from "./supabase-config.js";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    deleteDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

const TEACHER_UID = "KeJvbOCSSMf3XuzNh2gs4uNnGUR2";

const $ = id => document.getElementById(id);


// TEACHER ACCESS

async function checkTeacher() {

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
        throw new Error("Teacher account is not active.");
    }

}


// LIBRARY INTERFACE

function createLibraryManager() {

    if ($("libraryManager")) return;

    const page = $("library");

    if (!page) return;

    const panel = document.createElement("div");

    panel.id = "libraryManager";

    panel.innerHTML = `

    <style>

    #libraryManager {
        background: white;
        border-radius: 20px;
        padding: 28px;
        border: 1px solid #e4e7f1;
        margin-bottom: 25px;
    }

    .library-types {
        display: grid;
        grid-template-columns:
            repeat(3,minmax(0,1fr));
        gap: 12px;
        margin: 20px 0;
    }

    .library-type {
        border: 2px solid transparent;
        border-radius: 14px;
        padding: 22px 10px;
        cursor: pointer;
        font-size: 15px;
        font-weight: bold;
        color: #202b4b;
    }

    .library-type span {
        display: block;
        font-size: 32px;
        margin-bottom: 10px;
    }

    .library-type.selected {
        border-color: #7052d5;
        box-shadow: 0 3px 12px #7052d522;
    }

    .library-dropzone {
        border: 2px dashed #ad9de5;
        background: #f6f3ff;
        border-radius: 15px;
        padding: 28px;
        text-align: center;
        margin: 15px 0;
    }

    .library-dropzone.dragging {
        background: #e6ddff;
    }

    #libraryStatus {
        padding: 15px;
        margin-top: 15px;
        border-radius: 10px;
        background: #f2efff;
        white-space: pre-wrap;
    }

    .library-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 15px;
    }

    #libraryFileList .record {
        margin-top: 15px;
    }

    @media(max-width:650px) {

        .library-types {
            grid-template-columns: 1fr 1fr;
        }

        .library-grid {
            grid-template-columns: 1fr;
        }

    }

    </style>

    <h2>📚 Digital Library Manager</h2>

    <p class="muted">
        Upload files directly from your computer
        or add online learning resources.
    </p>

    <div class="library-types">

        <button type="button"
            class="library-type"
            data-type="pdf"
            style="background:#fce4e4">
            <span>📄</span>
            Upload PDF
        </button>

        <button type="button"
            class="library-type"
            data-type="image"
            style="background:#e6e0ff">
            <span>🖼️</span>
            Upload Image
        </button>

        <button type="button"
            class="library-type"
            data-type="youtube"
            style="background:#ffe6dc">
            <span>▶️</span>
            YouTube Video
        </button>

        <button type="button"
            class="library-type"
            data-type="audio"
            style="background:#dcecff">
            <span>🎧</span>
            Upload Audio
        </button>

        <button type="button"
            class="library-type"
            data-type="drive"
            style="background:#d9f4e7">
            <span>📁</span>
            Google Drive
        </button>

        <button type="button"
            class="library-type"
            data-type="website"
            style="background:#fff0ce">
            <span>🔗</span>
            Website Link
        </button>

    </div>

    <form id="libraryUploadForm">

        <label>Resource Title</label>

        <input id="libTitle"
            maxlength="200"
            required
            placeholder="e.g. Academic Vocabulary Practice">

        <label>Author / Publisher</label>

        <input id="libAuthor"
            placeholder="Author or publisher">

        <div class="library-grid">

            <div>

                <label>Category</label>

                <select id="libCategory">
                    <option>Grammar</option>
                    <option>Vocabulary</option>
                    <option>Reading</option>
                    <option>Writing</option>
                    <option>Listening</option>
                    <option>Speaking</option>
                    <option>IELTS</option>
                    <option>EAP</option>
                    <option>Fiction</option>
                    <option>Non-fiction</option>
                    <option>Reference</option>
                    <option>Other</option>
                </select>

            </div>

            <div>

                <label>English Level</label>

                <select id="libLevel">
                    <option>All Levels</option>
                    <option>A1</option>
                    <option>A2</option>
                    <option>B1</option>
                    <option>B2</option>
                    <option>C1</option>
                    <option>C2</option>
                </select>

            </div>

        </div>

        <label>Description</label>

        <textarea id="libDescription"
            rows="4"
            placeholder="Describe this learning resource.">
        </textarea>

        <div id="libraryFileArea"
            class="library-dropzone">

            <h3>☁️ Upload your file</h3>

            <p>
                Drag and drop or choose a file
                from your computer.
            </p>

            <input type="file"
                id="libraryFile"
                accept=".pdf">

            <p class="muted">
                Maximum file size: 50 MB
            </p>

            <p id="selectedFileName"></p>

        </div>

        <div id="libraryLinkArea" hidden>

            <label>Resource URL</label>

            <input type="url"
                id="libraryLink"
                placeholder="https://...">

        </div>

        <button type="submit"
            id="libraryPublish"
            class="primary">
            + Publish Resource
        </button>

    </form>

    <div id="libraryStatus" role="status" hidden>
    </div>

    <hr style="border:0;
        border-top:1px solid #e4e7f1;
        margin:30px 0">

    <div class="toolbar">

        <h2>Published Library Resources</h2>

        <button type="button"
            class="secondary"
            id="refreshLibraryFiles">
            ↻ Refresh
        </button>

    </div>

    <input id="librarySearch"
        placeholder="Search library resources...">

    <div id="libraryFileList"></div>

    `;

    page.prepend(panel);

    // Hide the old library forms.

    [...page.children].forEach(child => {

        if (child !== panel) {
            child.style.display = "none";
        }

    });

    initialiseLibrary();

}


let selectedType = "pdf";

let selectedFile = null;

let resources = [];

let busy = false;


const fileTypes = {
    pdf: {
        accept: ".pdf",
        extensions: ["pdf"]
    },
    image: {
        accept: ".jpg,.jpeg,.png",
        extensions: ["jpg","jpeg","png"]
    },
    audio: {
        accept: ".mp3",
        extensions: ["mp3"]
    }
};


const contentTypes = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    mp3: "audio/mpeg"
};


function status(message, success = false) {

    const box = $("libraryStatus");

    box.hidden = false;

    box.textContent = message;

    box.style.color =
        success ? "#187443" : "#5134ad";

}


function chooseType(type) {

    if (busy) return;

    selectedType = type;

    selectedFile = null;

    $("libraryFile").value = "";

    $("selectedFileName").textContent = "";

    $("libraryLink").value = "";

    document.querySelectorAll(".library-type")
        .forEach(button => {

            button.classList.toggle(
                "selected",
                button.dataset.type === type
            );

        });

    const isFile = Boolean(fileTypes[type]);

    $("libraryFileArea").hidden = !isFile;

    $("libraryLinkArea").hidden = isFile;

    $("libraryLink").required = !isFile;

    if (isFile) {

        $("libraryFile").accept =
            fileTypes[type].accept;

    }

}


function checkFile(file) {

    if (!file) {

        throw new Error("Please select a file.");

    }

    const extension = file.name
        .split(".").pop().toLowerCase();

    if (
        !fileTypes[selectedType] ||
        !fileTypes[selectedType]
            .extensions.includes(extension)
    ) {

        throw new Error(
            "Please select the correct file format."
        );

    }

    if (file.size === 0) {

        throw new Error("The file is empty.");

    }

    if (file.size > 50 * 1024 * 1024) {

        throw new Error(
            "The file exceeds the 50 MB limit."
        );

    }

    return extension;

}


function selectFile(file) {

    try {

        checkFile(file);

        selectedFile = file;

        $("selectedFileName").textContent =
            file.name + " · " +
            (file.size / 1024 / 1024)
                .toFixed(2) + " MB";

        if (!$("libTitle").value.trim()) {

            $("libTitle").value =
                file.name.replace(/\.[^.]+$/, "");

        }

    } catch (error) {

        selectedFile = null;

        $("libraryFile").value = "";

        $("selectedFileName").textContent = "";

        status(error.message);

    }

}


function validateLink(value) {

    const url = new URL(value);

    if (url.protocol !== "https:") {

        throw new Error(
            "Please use a secure HTTPS link."
        );

    }

    if (selectedType === "youtube") {

        const allowed = [
            "youtube.com",
            "www.youtube.com",
            "m.youtube.com",
            "youtu.be"
        ];

        if (!allowed.includes(url.hostname)) {

            throw new Error(
                "Please enter a valid YouTube URL."
            );

        }

    }

    if (selectedType === "drive") {

        if (![
            "drive.google.com",
            "docs.google.com"
        ].includes(url.hostname)) {

            throw new Error(
                "Please enter a Google Drive link."
            );

        }

    }

    return url.href;

}


// UPLOAD FILE AND SAVE RESOURCE

async function publishResource(event) {

    event.preventDefault();

    if (busy) return;

    busy = true;

    const button = $("libraryPublish");

    button.disabled = true;

    button.textContent = "Publishing...";

    let uploadedPath = null;

    let saved = false;

    try {

        await checkTeacher();

        // Refresh Firebase custom claims.

        await auth.currentUser.getIdToken(true);

        const resource = {

            title: $("libTitle").value.trim(),

            author: $("libAuthor").value.trim(),

            category: $("libCategory").value,

            level: $("libLevel").value,

            description:
                $("libDescription").value.trim(),

            type: selectedType,

            storagePath: "",

            link: "",

            createdAt: serverTimestamp(),

            updatedAt: serverTimestamp()

        };

        if (!resource.title) {

            throw new Error("Enter a resource title.");

        }

        if (fileTypes[selectedType]) {

            const extension =
                checkFile(selectedFile);

            const path =
                "materials/" +
                crypto.randomUUID() +
                "." + extension;

            status("Uploading file to the library...");

            const { error } =
                await libraryStorage.upload(
                    path,
                    selectedFile,
                    {
                        contentType:
                            contentTypes[extension],

                        upsert: false,

                        cacheControl: "300"
                    }
                );

            if (error) throw error;

            uploadedPath = path;

            resource.storagePath = path;

            resource.fileName = selectedFile.name;

            resource.fileSize = selectedFile.size;

            resource.mimeType =
                contentTypes[extension];

        } else {

            resource.link = validateLink(
                $("libraryLink").value.trim()
            );

        }

        await addDoc(
            collection(db, "library"),
            resource
        );

        saved = true;

        $("libraryUploadForm").reset();

        selectedFile = null;

        $("selectedFileName").textContent = "";

        status(
            "Resource published successfully!",
            true
        );

        await loadLibrary();

    } catch (error) {

        if (uploadedPath && !saved) {

            const cleanup =
                await libraryStorage.remove(
                    [uploadedPath]
                ).catch(() => ({
                    error: true
                }));

            if (cleanup.error) {

                console.error(
                    "Orphan file:", uploadedPath
                );

            }

        }

        status(
            "Unable to complete operation:\n" +
            (error.message || "Unknown error")
        );

    } finally {

        busy = false;

        button.disabled = false;

        button.textContent = "+ Publish Resource";

    }

}


// LOAD LIBRARY

async function loadLibrary() {

    await checkTeacher();

    const snapshot = await getDocs(
        collection(db, "library")
    );

    resources = snapshot.docs.map(record => ({

        ...record.data(),

        id: record.id

    }));

    resources.sort((a,b) =>
        (a.title || "").localeCompare(
            b.title || ""
        )
    );

    if ($("libraryCount")) {

        $("libraryCount").textContent =
            resources.length;

    }

    renderResources();

}


function makeElement(tag, text, className) {

    const el = document.createElement(tag);

    el.textContent = text || "";

    if (className) {

        el.className = className;

    }

    return el;

}


function actionButton(text, className, action) {

    const button =
        makeElement("button", text, className);

    button.type = "button";

    button.onclick = async () => {

        button.disabled = true;

        try {

            await action();

        } catch (error) {

            status(error.message);

        } finally {

            button.disabled = false;

        }

    };

    return button;

}


// OPEN PRIVATE FILE

async function openResource(resource) {

    const tab = window.open(
        "about:blank",
        "_blank"
    );

    if (!tab) {

        throw new Error(
            "Please allow browser pop-ups."
        );

    }

    tab.opener = null;

    try {

        await checkTeacher();

        if (resource.storagePath) {

            await auth.currentUser.getIdToken(true);

            const { data, error } =
                await libraryStorage.createSignedUrl(
                    resource.storagePath,
                    300
                );

            if (error) throw error;

            tab.location.replace(data.signedUrl);

        } else {

            const url = new URL(resource.link);

            if (!["https:","http:"]
                .includes(url.protocol)) {

                throw new Error("Invalid resource URL.");

            }

            tab.location.replace(url.href);

        }

    } catch (error) {

        tab.close();

        throw error;

    }

}


// DELETE RESOURCE

async function removeResource(resource) {

    if (!confirm(
        "Delete this library resource?"
    )) return;

    await checkTeacher();

    if (resource.storagePath) {

        await auth.currentUser.getIdToken(true);

        const { error } =
            await libraryStorage.remove(
                [resource.storagePath]
            );

        if (error) throw error;

    }

    await deleteDoc(
        doc(db, "library", resource.id)
    );

    status("Resource deleted.", true);

    await loadLibrary();

}


// DISPLAY LIBRARY RESOURCES

function renderResources() {

    const list = $("libraryFileList");

    list.replaceChildren();

    const search = $("librarySearch")
        .value.toLowerCase().trim();

    const filtered = resources.filter(resource =>

        [
            resource.title,
            resource.author,
            resource.category,
            resource.level
        ].join(" ").toLowerCase().includes(search)

    );

    if (!filtered.length) {

        list.appendChild(
            makeElement(
                "p",
                "No library resources found.",
                "muted"
            )
        );

        return;

    }

    const icons = {
        pdf: "📄",
        image: "🖼️",
        youtube: "▶️",
        audio: "🎧",
        drive: "📁",
        website: "🔗"
    };

    filtered.forEach(resource => {

        const card =
            makeElement("div","","record");

        card.appendChild(
            makeElement(
                "h3",
                (icons[resource.type] || "📚") +
                " " + resource.title
            )
        );

        card.appendChild(
            makeElement(
                "p",
                [
                    resource.author,
                    resource.category,
                    resource.level
                ].filter(Boolean).join(" · "),
                "muted"
            )
        );

        if (resource.description) {

            card.appendChild(
                makeElement(
                    "p",
                    resource.description
                )
            );

        }

        if (resource.fileName) {

            card.appendChild(
                makeElement(
                    "p",
                    resource.fileName,
                    "muted"
                )
            );

        }

        card.appendChild(
            actionButton(
                "👁 Preview / Open",
                "secondary",
                () => openResource(resource)
            )
        );

        card.appendChild(
            actionButton(
                "🗑 Delete",
                "danger",
                () => removeResource(resource)
            )
        );

        list.appendChild(card);

    });

}


// INITIALISE LIBRARY

function initialiseLibrary() {

    document.querySelectorAll(".library-type")
        .forEach(button => {

            button.onclick = () =>
                chooseType(button.dataset.type);

        });

    $("libraryFile").onchange = event => {

        selectFile(event.target.files[0]);

    };

    const dropzone = $("libraryFileArea");

    dropzone.ondragover = event => {

        event.preventDefault();

        dropzone.classList.add("dragging");

    };

    dropzone.ondragleave = () => {

        dropzone.classList.remove("dragging");

    };

    dropzone.ondrop = event => {

        event.preventDefault();

        dropzone.classList.remove("dragging");

        if (!busy) {

            selectFile(event.dataTransfer.files[0]);

        }

    };

    $("libraryUploadForm").onsubmit =
        publishResource;

    $("librarySearch").oninput =
        renderResources;

    $("refreshLibraryFiles").onclick = () => {

        loadLibrary().catch(
            error => status(error.message)
        );

    };

    chooseType("pdf");

    loadLibrary().catch(
        error => status(error.message)
    );

}


onAuthStateChanged(auth, async user => {

    if (!user || user.uid !== TEACHER_UID) {

        $("libraryManager")?.remove();

        return;

    }

    try {

        await checkTeacher();

        createLibraryManager();

    } catch (error) {

        console.error("Library access:", error);

    }

});
