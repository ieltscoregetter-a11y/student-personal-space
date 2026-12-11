
import { vocabularyUnits } from "./vocabulary-data.js";

const scenes = {

    "check in": "🧍 🛂 💻 🧳",
    "trolley": "🛒 🧳",
    "check-in desk": "🧑‍💻 🛎️ 🧳",
    "check": "🛂 🔍 ✅",
    "excess baggage": "🧳 ⚖️ ⚠️",
    "conveyor belt": "🧳 ➡️ 🧳 ➡️",
    "hand luggage": "🎒 💼 ✈️",
    "immigration officer": "👮 🛂 🧍",
    "security guard": "👮 🛡️",
    "departure lounge": "🪑 🧍 🪟 ✈️",
    "duty free": "🏪 🛍️ 🎁",
    "departures board": "🖥️ ✈️ 🕒",
    "announcement": "🎙️ 🔊",
    "board": "🚶 ➡️ ✈️",
    "departure gate": "🚪 ✈️ 🧍",
    "security check": "🧍 🔍 🎒",
    "passenger": "🧍 🎫 🧳",
    "on board": "✈️ 👥",
    "taxi": "🛬 ➡️",
    "runway": "🛣️ ✈️",
    "take off": "🛫 ☁️",
    "airliner": "☁️ ✈️ ☁️",
    "cabin crew": "🧑‍✈️ 🍱 🧑‍✈️",
    "aisle": "💺 🚶 💺",
    "turbulence": "☁️ ✈️ 🌪️",
    "seat belt": "💺 🔒",
    "headphones": "🎧 🎵",
    "land": "🛬 🛣️"

};

const blue = "#42638c";
const dark = "#203a59";
const yellow = "#f3bb57";

function suitcase(x,y,s=1) {

    return `
    <g transform="translate(${x} ${y}) scale(${s})">
        <rect x="12" y="-12" width="30" height="18"
              rx="5" fill="none"
              stroke="${dark}" stroke-width="5"/>
        <rect width="55" height="70"
              rx="8" fill="${blue}"/>
        <path d="M15 7V61 M40 7V61"
              stroke="#9eb9d6" stroke-width="4"/>
        <circle cx="12" cy="74" r="5" fill="${dark}"/>
        <circle cx="43" cy="74" r="5" fill="${dark}"/>
    </g>`;

}

function person(x,y,s=1,color=blue) {

    return `
    <g transform="translate(${x} ${y}) scale(${s})">
        <circle cx="0" cy="0" r="15" fill="#deb18f"/>
        <rect x="-18" y="19" width="36" height="54"
              rx="12" fill="${color}"/>
        <path d="M-9 72V108 M9 72V108"
              stroke="${dark}" stroke-width="12"
              stroke-linecap="round"/>
        <path d="M-18 26L-33 60 M18 26L33 60"
              stroke="${color}" stroke-width="10"
              stroke-linecap="round"/>
    </g>`;

}

function plane(x,y,s=1,angle=0) {

    return `
    <g transform="translate(${x} ${y})
                  rotate(${angle}) scale(${s})">
        <path d="M-92 -8
                 L70 -8
                 Q103 -7 115 8
                 Q100 21 70 21
                 L-92 21
                 L-112 7 Z"
              fill="#ffffff"
              stroke="${dark}" stroke-width="2"/>
        <path d="M-68 -8L-92 -52
                 L-75 -52L-39 -8"
              fill="${blue}"/>
        <path d="M-12 13L-48 70
                 L-19 70L42 13"
              fill="${blue}"/>
        <path d="M-70 26H70"
              stroke="${yellow}" stroke-width="5"/>
        ${Array.from({length:9},(_,i)=>`
            <rect x="${-55+i*14}" y="0"
                  width="8" height="8"
                  rx="3" fill="${dark}"/>
        `).join("")}
        <circle cx="-48" cy="30" r="8" fill="${dark}"/>
        <circle cx="58" cy="30" r="8" fill="${dark}"/>
    </g>`;

}

function seat(x,y,s=1) {

    return `
    <g transform="translate(${x} ${y}) scale(${s})">
        <rect width="40" height="80"
              rx="10" fill="${blue}"/>
        <rect x="0" y="56" width="75"
              height="28" rx="8" fill="${blue}"/>
        <path d="M18 84V111 M65 84V111"
              stroke="${dark}" stroke-width="7"/>
    </g>`;

}

function passport(x,y) {

    return `
    <g transform="translate(${x} ${y})">
        <rect width="60" height="82"
              rx="5" fill="#326557"/>
        <circle cx="30" cy="39" r="17"
                fill="none" stroke="#f1ce77"
                stroke-width="2"/>
        <ellipse cx="30" cy="39"
                 rx="7" ry="17"
                 fill="none" stroke="#f1ce77"
                 stroke-width="2"/>
        <path d="M13 39H47"
              stroke="#f1ce77" stroke-width="2"/>
    </g>`;

}

function desk(x,y,w=140) {

    return `
    <rect x="${x}" y="${y}"
          width="${w}" height="75"
          rx="7" fill="#a3b7cd"/>
    <rect x="${x-7}" y="${y-7}"
          width="${w+14}" height="15"
          rx="5" fill="${dark}"/>`;

}

function runway() {

    return `
    <rect x="0" y="205" width="600"
          height="85" fill="#697587"/>
    <path d="M0 248H600"
          stroke="white" stroke-width="5"
          stroke-dasharray="42 23"/>
    <path d="M0 214H600 M0 281H600"
          stroke="#ffffff" stroke-width="3"/>`;

}

function arrow(x,y) {

    return `
    <path d="M${x} ${y}h65 l-15 -12
             m15 12l-15 12"
          stroke="${yellow}" stroke-width="7"
          fill="none" stroke-linecap="round"
          stroke-linejoin="round"/>`;

}

const drawings = {

    "check in": () => `
        ${person(205,115)}
        ${person(365,95,.85)}
        ${desk(300,155)}
        ${passport(315,115)}
        ${suitcase(125,175,.9)}
    `,

    "trolley": () => `
        ${suitcase(225,100,1.3)}
        ${suitcase(305,140,.8)}
        <path d="M190 90L210 245H390"
              fill="none" stroke="${dark}"
              stroke-width="10"/>
        <circle cx="230" cy="260" r="12" fill="${dark}"/>
        <circle cx="365" cy="260" r="12" fill="${dark}"/>
    `,

    "check-in desk": () => `
        ${person(300,85,.9)}
        ${desk(180,150,240)}
        <rect x="330" y="95" width="58"
              height="48" rx="5" fill="${dark}"/>
        ${suitcase(100,160,1)}
        ${person(470,120,.9)}
    `,

    "check": () => `
        ${passport(235,85)}
        <circle cx="330" cy="160" r="43"
                fill="none" stroke="${blue}"
                stroke-width="12"/>
        <path d="M360 190L405 240"
              stroke="${dark}" stroke-width="14"
              stroke-linecap="round"/>
        <path d="M200 220L220 240L260 195"
              stroke="#22946a" stroke-width="12"
              fill="none"/>
    `,

    "excess baggage": () => `
        ${suitcase(260,70,1.7)}
        <rect x="220" y="210" width="180"
              height="50" rx="10" fill="${dark}"/>
        <rect x="260" y="220" width="100"
              height="30" rx="4" fill="#ffffff"/>
        <text x="310" y="242"
              text-anchor="middle"
              font-size="20" fill="#b93542">
              35 kg
        </text>
        <circle cx="430" cy="120" r="27" fill="#d94a55"/>
        <text x="430" y="130"
              text-anchor="middle"
              font-size="32" fill="white">!</text>
    `,

    "conveyor belt": () => `
        <rect x="75" y="200" width="450"
              height="52" rx="26" fill="${dark}"/>
        ${Array.from({length:12},(_,i)=>`
            <circle cx="${100+i*35}" cy="226"
                    r="13" fill="#9eb3ca"/>
        `).join("")}
        ${suitcase(130,120,1)}
        ${suitcase(280,110,1.1)}
        ${suitcase(420,140,.75)}
    `,

    "hand luggage": () => `
        <rect x="140" y="55" width="320"
              height="100" rx="20"
              fill="#ffffff" stroke="${blue}"
              stroke-width="5"/>
        ${suitcase(220,70,.9)}
        ${suitcase(320,80,.75)}
        ${seat(140,180,.7)}
        ${seat(300,180,.7)}
    `,

    "immigration officer": () => `
        ${person(200,110,.9)}
        ${person(390,90,.9,"#315d52")}
        ${desk(320,150)}
        ${passport(270,140)}
        <rect x="340" y="45" width="100"
              height="25" rx="5" fill="${dark}"/>
    `,

    "security guard": () => `
        ${person(300,90,1.45,"#263e60")}
        <path d="M260 65H340L320 45H280Z"
              fill="${dark}"/>
        <path d="M350 130l40 12v32
                 q-20 25 -40 0Z"
              fill="${yellow}"/>
    `,

    "departure lounge": () => `
        <rect x="80" y="30" width="440" height="130"
              rx="12" fill="#bad9eb"
              stroke="${blue}" stroke-width="6"/>
        ${plane(300,90,.9)}
        ${seat(100,175,.8)}
        ${seat(235,175,.8)}
        ${seat(370,175,.8)}
    `,

    "duty free": () => `
        <rect x="130" y="65" width="340"
              height="210" rx="10" fill="#ffffff"/>
        <rect x="115" y="55" width="370"
              height="35" rx="7" fill="${blue}"/>
        ${[160,250,340].map(x=>`
            <rect x="${x}" y="140"
                  width="65" height="90"
                  rx="7" fill="${yellow}"/>
            <path d="M${x+15} 140v-15
                     q17 -25 34 0v15"
                  fill="none" stroke="${dark}"
                  stroke-width="5"/>
        `).join("")}
    `,

    "departures board": () => `
        <rect x="90" y="35" width="420"
              height="240" rx="15" fill="${dark}"/>
        ${["09:30   Baku       A12",
           "10:15   London     B04",
           "11:40   Istanbul   C09",
           "12:20   Paris      A08"].map((t,i)=>`
            <text x="125" y="${90+i*48}"
                  fill="#f3d477"
                  font-size="23"
                  font-family="monospace">${t}</text>
        `).join("")}
    `,

    "announcement": () => `
        <rect x="260" y="65" width="80" height="125"
              rx="40" fill="${dark}"/>
        <path d="M235 145V160Q235 225 300 225
                 Q365 225 365 160V145"
              fill="none" stroke="${blue}"
              stroke-width="10"/>
        <path d="M300 225V270M250 270H350"
              stroke="${dark}" stroke-width="10"/>
        <path d="M200 100Q160 150 200 200
                 M400 100Q440 150 400 200"
              fill="none" stroke="${yellow}"
              stroke-width="8"/>
    `,

    "board": () => `
        ${plane(410,100,1.25)}
        ${person(125,130,.9)}
        ${suitcase(70,205,.65)}
        ${arrow(170,190)}
        <path d="M250 275V240H275V210H300
                 V180H325V150H350"
              fill="none" stroke="${blue}"
              stroke-width="12"/>
    `,

    "departure gate": () => `
        <rect x="220" y="75" width="160" height="205"
              fill="#b4d2e8"
              stroke="${dark}" stroke-width="8"/>
        <rect x="210" y="25" width="180" height="45"
              rx="8" fill="${dark}"/>
        <text x="300" y="55" text-anchor="middle"
              font-size="25" fill="white">A 12</text>
        ${person(155,145,.9)}
        ${suitcase(90,215,.65)}
    `,

    "security check": () => `
        <path d="M220 270V45H380V270"
              fill="none" stroke="${blue}"
              stroke-width="22"/>
        ${person(300,125,1)}
        ${suitcase(110,180,.95)}
        ${person(460,115,.9,"#263e60")}
    `,

    "passenger": () => `
        ${person(280,85,1.4)}
        ${suitcase(355,165,1.2)}
        <rect x="180" y="150" width="80" height="40"
              rx="5" fill="#ffffff"
              stroke="${blue}" stroke-width="3"/>
        <path d="M193 163H245M193 175H230"
              stroke="${blue}" stroke-width="4"/>
    `,

    "on board": () => `
        <rect x="60" y="60" width="480" height="205"
              rx="90" fill="#ffffff"
              stroke="${blue}" stroke-width="6"/>
        ${[115,205,295,385,475].map(x=>`
            <circle cx="${x}" cy="125" r="25"
                    fill="#b9d8ed"/>
            <circle cx="${x}" cy="125" r="12"
                    fill="#deb18f"/>
            <rect x="${x-18}" y="140"
                  width="36" height="38"
                  rx="12" fill="${blue}"/>
        `).join("")}
    `,

    "taxi": () => `
        ${runway()}
        ${plane(290,180,1.5)}
        ${arrow(440,170)}
    `,

    "runway": () => `
        <path d="M250 30H350L520 290H80Z"
              fill="#6a7787"/>
        <path d="M300 40V285"
              stroke="white" stroke-width="6"
              stroke-dasharray="24 18"/>
        <path d="M260 50L115 275
                 M340 50L485 275"
              stroke="white" stroke-width="4"/>
        ${plane(300,110,.65)}
    `,

    "take off": () => `
        ${runway()}
        ${plane(300,145,1.45,-20)}
        <path d="M420 185L490 80"
              stroke="${yellow}"
              stroke-width="7"
              stroke-dasharray="10 8"/>
    `,

    "airliner": () => `
        ${plane(300,150,2)}
        <g fill="white" opacity=".9">
            <ellipse cx="100" cy="65" rx="60" ry="18"/>
            <ellipse cx="485" cy="75" rx="65" ry="20"/>
        </g>
    `,

    "cabin crew": () => `
        ${seat(75,170,.8)}
        ${seat(430,170,.8)}
        ${person(240,90,1.4,"#263e60")}
        <rect x="295" y="180" width="95" height="80"
              rx="6" fill="#aebdd0"/>
        <rect x="305" y="160" width="70" height="25"
              rx="5" fill="${yellow}"/>
        <circle cx="310" cy="267" r="7" fill="${dark}"/>
        <circle cx="375" cy="267" r="7" fill="${dark}"/>
    `,

    "aisle": () => `
        ${[60,140,410,490].map(x=>`
            ${seat(x,40,.65)}
            ${seat(x,175,.65)}
        `).join("")}
        <path d="M250 0H350V300H250Z"
              fill="#d1dbe9"/>
        ${person(300,125,1)}
    `,

    "turbulence": () => `
        ${plane(300,150,1.6,-8)}
        <g fill="none" stroke="${blue}"
           stroke-width="6">
            <path d="M50 50Q90 10 130 50T210 50"/>
            <path d="M390 235Q430 195 470 235T550 235"/>
            <path d="M70 230L85 210L100 230L115 210"/>
            <path d="M480 70L495 50L510 70L525 50"/>
        </g>
    `,

    "seat belt": () => `
        <path d="M115 80L260 150"
              stroke="${dark}" stroke-width="45"
              stroke-linecap="round"/>
        <path d="M485 220L340 150"
              stroke="${dark}" stroke-width="45"
              stroke-linecap="round"/>
        <rect x="235" y="115" width="100" height="70"
              rx="10" fill="#b9c4d1"
              stroke="${blue}" stroke-width="5"/>
        <rect x="260" y="135" width="50" height="30"
              rx="5" fill="${yellow}"/>
    `,

    "headphones": () => `
        <path d="M200 190V125
                 A100 100 0 0 1 400 125V190"
              fill="none" stroke="${dark}"
              stroke-width="23"/>
        <rect x="175" y="145" width="65" height="105"
              rx="25" fill="${blue}"/>
        <rect x="360" y="145" width="65" height="105"
              rx="25" fill="${blue}"/>
    `,

    "land": () => `
        ${runway()}
        ${plane(300,140,1.45,12)}
        <path d="M100 65L155 115"
              stroke="${yellow}"
              stroke-width="7"
              stroke-dasharray="10 8"/>
    `

};
Object.assign(drawings, {
    "open a bank account": () => bankingScene("🏦", "📝", "✓"),
    "current account": () => bankingScene("🏦", "💳", "→"),
    "savings account": () => bankingScene("🪙", "🐖", "→"),
    "account balance": () => bankingScene("📱", "💰", "="),
    "deposit money": () => bankingScene("💵", "🏦", "→"),
    "withdraw cash": () => bankingScene("🏧", "💵", "→"),
    "bank transfer": () => bankingScene("🏦", "🏦", "→"),
    "debit card": () => bankingScene("💳", "🛒", "→"),
    "bank statement": () => bankingScene("🏦", "📄", "→"),
    "monthly fee": () => bankingScene("📅", "💵", "−")
});

function bankingScene(left, right, symbol) {
    return `
        <rect x="85" y="65" width="160" height="170" rx="22" fill="#fff"/>
        <rect x="355" y="65" width="160" height="170" rx="22" fill="#fff"/>
        <g text-anchor="middle" font-size="68">
            <text x="165" y="174">${left}</text>
            <text x="435" y="174">${right}</text>
        </g>
        <text x="300" y="168" text-anchor="middle"
              font-size="54" font-weight="700" fill="${dark}">${symbol}</text>`;
}
function makeImage(word) {

    const drawing = drawings[word];

    const content = drawing
        ? drawing()
        : `<text x="300" y="165"
                 text-anchor="middle"
                 font-size="65">
                 ${scenes[word] || "📚"}
           </text>`;

    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg"
             viewBox="0 0 600 300">

            <defs>
                <linearGradient id="background"
                    x1="0" y1="0" x2="1" y2="1">
                    <stop stop-color="#eef4fc"/>
                    <stop offset="1"
                          stop-color="#dce7f5"/>
                </linearGradient>
            </defs>

            <rect width="600" height="300"
                  rx="20" fill="url(#background)"/>

            ${content}

        </svg>
    `;

    return "data:image/svg+xml;charset=utf-8,"
        + encodeURIComponent(svg);

}


// VISUAL DESIGN

const style = document.createElement("style");

style.textContent = `

.vocabulary-visual {
    width: 100%;
    max-height: 250px;
    object-fit: contain;
    display: block;
    border-radius: 16px;
    margin: 12px 0;
    background: #eef4fc;
}

#flashcard.visual-flip {
    animation: vocabularyFlip .35s ease;
}

@keyframes vocabularyFlip {

    from {
        transform: perspective(1000px) rotateY(-85deg);
        opacity: .4;
    }

    to {
        transform: perspective(1000px) rotateY(0deg);
        opacity: 1;
    }

}

#visualQuizDialog {
    width: min(700px, 94vw);
    max-height: 90vh;
    border: 0;
    border-radius: 20px;
    padding: 28px;
    color: #24334c;
    box-shadow: 0 20px 60px #0003;
}

#visualQuizDialog::backdrop {
    background: #17263fc9;
}

.visual-option {
    display: block;
    width: 100%;
    padding: 15px;
    margin: 10px 0;
    border: 1px solid #dce3ee;
    border-radius: 10px;
    background: white;
    text-align: left;
}

.visual-option:hover {
    background: #eee9ff;
}

.visual-option.correct {
    background: #dcf5e6;
    border-color: #16835b;
}

.visual-option.wrong {
    background: #fce3e6;
    border-color: #bd4655;
}

.visual-feedback {
    padding: 15px;
    background: #f1f4fa;
    border-radius: 10px;
    line-height: 1.7;
    margin: 15px 0;
}

@media(prefers-reduced-motion:reduce) {
    #flashcard.visual-flip {
        animation: none;
    }
}

`;

document.head.appendChild(style);


// ATTACH IMAGES TO EXISTING FLASHCARDS

let previousWord = null;
let previousFace = null;

function enhanceFlashcard() {

    const card = document.getElementById("flashcard");

    if (!card || card.dataset.visualReady) return;

    const heading = card.querySelector("h2");

    if (!heading) return;

    const headingText = heading.textContent.trim();

    const allCards = vocabularyUnits.flatMap(
        unit => unit.flashcards
    );

    const item = allCards.find(c =>

        c.word === headingText ||
        c.meaningAZ === headingText

    );

    if (!item) return;

    card.dataset.visualReady = "true";

    const face = item.word === headingText
        ? "front"
        : "back";

    const image = document.createElement("img");

    image.className = "vocabulary-visual";

    image.src = makeImage(item.word);

    image.alt = "Vocabulary illustration: " + item.word;

    image.draggable = false;

    card.before(image);

    if (
        previousWord === item.word &&
        previousFace !== face
    ) {

        card.classList.add("visual-flip");

    }

    previousWord = item.word;

    previousFace = face;

    const unit = vocabularyUnits.find(
        u => u.flashcards.includes(item)
    );

    if (
        unit &&
        !document.getElementById("visualQuizButton")
    ) {

        const button = document.createElement("button");

        button.id = "visualQuizButton";

        button.className = "btn btn-primary";

        button.textContent = "🖼 Visual Vocabulary Quiz";

        button.style.margin = "15px 0";

        button.onclick = () => startVisualQuiz(unit);

        document.getElementById("stageContent")
            .appendChild(button);

    }

}


// WATCH FLASHCARD NAVIGATION

const stage = document.getElementById("stageContent");

if (stage) {

    const observer = new MutationObserver(() => {

        enhanceFlashcard();

    });

    observer.observe(stage, {
        childList: true
    });

    enhanceFlashcard();

}


// VISUAL QUIZ

function shuffle(items) {

    const result = [...items];

    for (let i = result.length - 1; i > 0; i--) {

        const j = Math.floor(
            Math.random() * (i + 1)
        );

        [result[i], result[j]] =
            [result[j], result[i]];

    }

    return result;

}

function startVisualQuiz(unit) {

    document.getElementById("visualQuizDialog")
        ?.remove();

    const pool = unit.flashcards.filter(
        card => drawings[card.word]
    );

    if (pool.length < 4) {

        alert("Not enough illustrated vocabulary items.");

        return;

    }

    const questions = shuffle(pool);

    let index = 0;

    let score = 0;

    const dialog = document.createElement("dialog");

    dialog.id = "visualQuizDialog";

    document.body.appendChild(dialog);

    dialog.addEventListener("close", () => {

        dialog.remove();

    });

    function renderQuestion() {

        const question = questions[index];

        dialog.replaceChildren();

        const title = document.createElement("h2");

        title.textContent = "Visual Vocabulary Quiz";

        dialog.appendChild(title);

        const counter = document.createElement("p");

        counter.textContent =
            `Question ${index + 1} / ${questions.length}`;

        dialog.appendChild(counter);

        const instruction = document.createElement("p");

        instruction.textContent =
            "Şəklə baxın və ona uyğun ingilis sözünü seçin.";

        dialog.appendChild(instruction);

        const image = document.createElement("img");

        image.src = makeImage(question.word);

        image.className = "vocabulary-visual";

        image.alt = "Vocabulary question illustration";

        dialog.appendChild(image);

        const options = shuffle([

            question,

            ...shuffle(
                pool.filter(
                    card => card.word !== question.word
                )
            ).slice(0,3)

        ]);

        const optionButtons = [];

        options.forEach(option => {

            const button = document.createElement("button");

            button.className = "visual-option";

            button.textContent = option.word;

            button.dataset.word = option.word;

            optionButtons.push(button);

            button.onclick = () => {

                optionButtons.forEach(b => {

                    b.disabled = true;

                    if (b.dataset.word === question.word) {

                        b.classList.add("correct");

                    }

                });

                if (option.word === question.word) {

                    score++;

                } else {

                    button.classList.add("wrong");

                }

                const feedback = document.createElement("div");

                feedback.className = "visual-feedback";

                feedback.textContent =
                    `${question.word} — ${question.meaningAZ}`;

                dialog.appendChild(feedback);

                const next = document.createElement("button");

                next.className = "btn btn-primary";

                next.textContent =

                    index === questions.length - 1
                    ? "View Results"
                    : "Next Question →";

                next.onclick = () => {

                    index++;

                    if (index === questions.length) {

                        renderResults();

                    } else {

                        renderQuestion();

                    }

                };

                dialog.appendChild(next);

            };

            dialog.appendChild(button);

        });

        const close = document.createElement("button");

        close.className = "btn btn-secondary";

        close.textContent = "Close Quiz";

        close.onclick = () => dialog.close();

        dialog.appendChild(close);

    }

    function renderResults() {

        dialog.replaceChildren();

        const heading = document.createElement("h2");

        heading.textContent = "Quiz Completed!";

        const result = document.createElement("h1");

        result.textContent = Math.round(
            score / questions.length * 100
        ) + "%";

        const details = document.createElement("p");

        details.textContent =
            `${score} / ${questions.length} correct answers`;

        const retry = document.createElement("button");

        retry.className = "btn btn-primary";

        retry.textContent = "Try Again";

        retry.onclick = () => {

            dialog.close();

            startVisualQuiz(unit);

        };

        const close = document.createElement("button");

        close.className = "btn btn-secondary";

        close.textContent = "Return to Flashcards";

        close.onclick = () => dialog.close();

        dialog.append(
            heading,
            result,
            details,
            retry,
            close
        );

    }

    renderQuestion();

    dialog.showModal();

}
