"use strict";

const boardSize = 12;
const goal = 6;
const presets = {
  trio: { name: "Trio", colors: ["teal", "coral", "violet"], shapes: ["circle", "square", "diamond"] },
  orchard: { name: "Orchard", colors: ["blue", "orange", "magenta"], shapes: ["capsule", "leaf", "arch"] }
};
let activePreset = presets.trio;
const fills = ["outline", "striped", "solid"];

const symbolPaths = {
  circle: "M16 3a13 13 0 1 1 0 26 13 13 0 1 1 0-26Z",
  square: "M6 3h20a3 3 0 0 1 3 3v20a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z",
  diamond: "M16 2 30 16 16 30 2 16Z",
  capsule: "M10 8h12a8 8 0 1 1 0 16H10a8 8 0 1 1 0-16Z",
  leaf: "M3 29C1 10 10 1 29 3c2 19-7 28-26 26Z",
  arch: "M3 29V16a13 13 0 0 1 26 0v13Z"
};
let stripeId = 0;

function svgElement(tag, attributes) {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

function makeSymbol(color, shape, shading) {
  const svg = svgElement("svg", {
    class: `symbol ${color}`,
    viewBox: "0 0 32 32",
    "aria-hidden": "true"
  });
  let fill = shading === "solid" ? "currentColor" : "none";

  if (shading === "striped") {
    const id = `symbol-stripes-${++stripeId}`;
    const pattern = svgElement("pattern", { id, width: "5", height: "5", patternUnits: "userSpaceOnUse" });
    pattern.append(svgElement("path", { d: "M0 2.5H5", stroke: "currentColor", "stroke-width": "1.5" }));
    const defs = svgElement("defs", {});
    defs.append(pattern);
    svg.append(defs);
    fill = `url(#${id})`;
  }

  svg.append(svgElement("path", {
    d: symbolPaths[shape],
    fill,
    stroke: "currentColor",
    "stroke-width": "2.3",
    "stroke-linejoin": "round"
  }));
  return svg;
}

const deck = Array.from({ length: 81 }, (_, id) => {
  const features = [27, 9, 3, 1].map(place => Math.floor(id / place) % 3);
  return { id, features };
});

function isSet(first, second, third) {
  // Each feature is encoded as 0, 1 or 2. Its sum is divisible by three
  // precisely when the three values are all equal or all distinct.
  return first.features.every((value, index) =>
    (value + second.features[index] + third.features[index]) % 3 === 0
  );
}

function setKey(cards) {
  return cards.map(card => card.id).sort((a, b) => a - b).join(",");
}

function findSets(cards) {
  const sets = new Set();
  for (let first = 0; first < cards.length - 2; first++) {
    for (let second = first + 1; second < cards.length - 1; second++) {
      for (let third = second + 1; third < cards.length; third++) {
        const trio = [cards[first], cards[second], cards[third]];
        if (isSet(...trio)) sets.add(setKey(trio));
      }
    }
  }
  return sets;
}

function generatePuzzle(previous = []) {
  const previousKey = setKey(previous);
  while (true) {
    const pool = [...deck];
    for (let index = 0; index < boardSize; index++) {
      const swap = index + Math.floor(Math.random() * (pool.length - index));
      [pool[index], pool[swap]] = [pool[swap], pool[index]];
    }

    const cards = pool.slice(0, boardSize);
    if (setKey(cards) === previousKey) continue;
    const solutions = findSets(cards);
    if (solutions.size === goal) {
      cards.sort(({ features: [colorA, shapeA, fillA, countA] },
        { features: [colorB, shapeB, fillB, countB] }) =>
        countA - countB || fillA - fillB || colorA - colorB || shapeA - shapeB
      );
      return { cards, solutions };
    }
  }
}

const board = document.querySelector("#cards");
const puzzleBoard = document.querySelector("#puzzle-board");
const confetti = document.querySelector("#confetti");
const refresh = document.querySelector("#refresh");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const hint = document.querySelector("#hint");
const clearHint = document.querySelector("#clear-hint");
const solvedSets = document.querySelector("#solved-sets");

let puzzle;
const selected = new Map();
const found = new Set();
const feedback = new WeakMap();
let hintKey;
let revealed = 0;

function announce(message) {
  status.textContent = message;
}

function updateProgress() {
  score.textContent = `(${found.size} / ${goal})`;
}

function celebrateCompletion() {
  puzzleBoard.classList.add("complete");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const colors = ["#cc9020", "#c84c5d", "#2c9b87", "#7956c5"];
  const pieces = Array.from({ length: 42 }, (_, index) => {
    const piece = document.createElement("span");
    piece.style.backgroundColor = colors[index % colors.length];
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.setProperty("--drift", `${Math.random() * 120 - 60}px`);
    piece.style.animationDelay = `${Math.random() * 350}ms`;
    piece.addEventListener("animationend", () => piece.remove(), { once: true });
    return piece;
  });
  confetti.replaceChildren(...pieces);
}

function updateHint() {
  const targets = hintKey?.split(",").map(Number) ?? [];
  const hintedCards = puzzle.cards.filter(card => targets.includes(card.id)).slice(0, revealed);
  puzzle.cards.forEach((card, index) => {
    board.children[index].classList.toggle("hinted", hintedCards.includes(card));
  });
  hint.disabled = found.size === goal || revealed === 3;
  clearHint.disabled = revealed === 0;
  return hintedCards;
}

function resetHint() {
  hintKey = undefined;
  revealed = 0;
  updateHint();
}

hint.addEventListener("click", () => {
  if (hint.disabled) return;
  if (!hintKey) hintKey = [...puzzle.solutions].find(key => !found.has(key));
  revealed++;
  const numbers = updateHint().map(card => puzzle.cards.indexOf(card) + 1);
  announce(`Hint (${revealed}/3): ${revealed === 1 ? "card" : "cards"} ${numbers.join(", ")}.`);
});

clearHint.addEventListener("click", () => {
  resetHint();
  announce("Hint cleared.");
  hint.focus();
});

function updateBlockedCard() {
  const pair = [...selected.keys()];
  puzzle.cards.forEach((card, index) => {
    const choice = board.children[index];
    const blocked = pair.length === 2 && !selected.has(card) &&
      found.has(setKey([...pair, card]));
    choice.classList.toggle("already-solved", blocked);
    choice.setAttribute("aria-disabled", String(blocked || found.size === goal));
  });
}

function flashResult(buttons, correct) {
  const ring = correct ? "#218446" : "#d13745";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const visible = { boxShadow: `inset 0 0 0 3px ${ring}, 0 2px 0 #ddd9e8` };
  const frames = reducedMotion ? [visible, visible] : [
    visible,
    { ...visible, offset: 0.35 },
    { boxShadow: "inset 0 0 0 3px transparent, 0 2px 0 #ddd9e8" }
  ];

  for (const button of buttons) {
    feedback.get(button)?.cancel();
    feedback.set(button, button.animate(frames, { duration: 750, easing: "ease-out" }));
  }
}

function chooseCard(card, button) {
  if (button.getAttribute("aria-disabled") === "true") return;

  feedback.get(button)?.cancel();

  if (selected.delete(card)) {
    button.setAttribute("aria-pressed", "false");
    updateBlockedCard();
    announce("Select any three cards to check a set.");
    return;
  }

  selected.set(card, button);
  button.setAttribute("aria-pressed", "true");
  if (selected.size < 3) {
    updateBlockedCard();
    const blocked = board.querySelector(".already-solved");
    announce(blocked ? `Card ${Number(blocked.dataset.cardIndex) + 1} completes a set you already found.` :
      "Select any three cards to check a set.");
    return;
  }

  const trio = [...selected.keys()];
  const key = setKey(trio);
  const correct = puzzle.solutions.has(key);
  for (const choice of selected.values()) choice.setAttribute("aria-pressed", "false");
  flashResult(selected.values(), correct);
  selected.clear();

  if (!correct) {
    announce("Invalid set.");
  } else {
    found.add(key);
    if (key === hintKey) resetHint();
    else if (found.size === goal) updateHint();
    showSolvedSet(trio);
    updateProgress();
    if (found.size === goal) celebrateCompletion();
    announce(found.size === goal ? "Puzzle solved! You found all six sets." :
      `Set found. ${found.size} of ${goal}.`);
  }
  updateBlockedCard();
}

function showSolvedSet(trio) {
  const row = document.createElement("li");
  puzzle.cards.forEach((card, index) => {
    if (trio.includes(card)) {
      const preview = document.createElement("span");
      preview.className = "card-face preview";
      preview.setAttribute("role", "img");
      renderCard(preview, card, index);
      row.append(preview);
    }
  });

  solvedSets.append(row);
}

function renderCard(element, card, index, { colors, shapes } = activePreset) {
  element.replaceChildren();
  const numbered = index !== undefined;
  if (numbered) element.dataset.cardIndex = index;
  const [color, shape, fill, number] = card.features;
  const count = number + 1;
  element.setAttribute("aria-label",
    `${numbered ? `Card ${index + 1}: ` : ""}${count} ${fills[fill]} ${colors[color]} ${shapes[shape]}${count > 1 ? "s" : ""}`
  );

  for (let symbol = 0; symbol < count; symbol++) {
    element.append(makeSymbol(colors[color], shapes[shape], fills[fill]));
  }
}

function makeCard(card, index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "card-face card";
  button.setAttribute("aria-pressed", "false");
  renderCard(button, card, index);
  button.addEventListener("click", () => chooseCard(card, button));
  return button;
}

function startPuzzle() {
  puzzle = generatePuzzle(puzzle?.cards);
  selected.clear();
  found.clear();
  solvedSets.replaceChildren();
  puzzleBoard.classList.remove("complete");
  confetti.replaceChildren();
  board.replaceChildren(...puzzle.cards.map(makeCard));
  resetHint();
  updateProgress();
  announce("Select any three cards to check a set.");
}

const exampleGroups = [
  {
    container: document.querySelector("#single-examples"),
    examples: [
      ["Number", "One, two, and three symbols.", [3]],
      ["Shading", "Outline, striped, and solid.", [2]],
      ["Color", "Three different colors.", [0]],
      ["Shape", "Three different shapes.", [1]]
    ]
  },
  {
    container: document.querySelector("#mixed-examples"),
    examples: [
      ["Two features differ", "Number and color differ. Shading and shape match.", [3, 0]],
      ["Three features differ", "Number, shading, and shape differ. Color matches.", [3, 2, 1]]
    ]
  }
];

function renderExamples() {
  for (const { container, examples } of exampleGroups) {
    const figures = examples.map(([title, explanation, varying]) => {
      const figure = document.createElement("figure");
      const caption = document.createElement("figcaption");
      const heading = document.createElement("strong");
      heading.textContent = title;
      const description = document.createElement("span");
      description.textContent = explanation;
      caption.append(heading, description);

      const row = document.createElement("div");
      row.className = "example-cards";
      for (let value = 0; value < 3; value++) {
        const card = document.createElement("span");
        card.className = "card-face preview";
        card.setAttribute("role", "img");
        const features = [0, 0, 0, 0].map((base, feature) => varying.includes(feature) ? value : base);
        renderCard(card, { features });
        row.append(card);
      }
      figure.append(caption, row);
      return figure;
    });
    container.replaceChildren(...figures);
  }
}

const appearance = document.querySelector("#appearance");

function updateAppearance() {
  renderExamples();
  for (const element of document.querySelectorAll("[data-card-index]")) {
    const index = Number(element.dataset.cardIndex);
    renderCard(element, puzzle.cards[index], index);
  }
}

for (const [key, preset] of Object.entries(presets)) {
  const option = document.createElement("label");
  option.className = "preset-option";

  const radio = document.createElement("input");
  radio.type = "radio";
  radio.name = "preset";
  radio.value = key;
  radio.checked = preset === activePreset;
  radio.addEventListener("change", () => {
    if (!radio.checked) return;
    activePreset = preset;
    updateAppearance();
  });

  const name = document.createElement("strong");
  name.textContent = preset.name;

  const samples = document.createElement("span");
  samples.className = "example-cards preset-samples";
  samples.setAttribute("aria-hidden", "true");
  for (let value = 0; value < 3; value++) {
    const sample = document.createElement("span");
    sample.className = "card-face preview";
    renderCard(sample, { features: [value, value, value, 2 - value] }, undefined, preset);
    samples.append(sample);
  }

  option.append(radio, name, samples);
  appearance.append(option);
}

const navigation = document.querySelectorAll("[data-view]");
for (const button of navigation) {
  button.addEventListener("click", () => {
    for (const item of navigation) {
      const active = item === button;
      document.getElementById(item.dataset.view).hidden = !active;
      if (active) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    }
    window.scrollTo(0, 0);
  });
}

refresh.addEventListener("click", () => {
  startPuzzle();
  announce("New puzzle ready. Select any three cards to start.");
});
renderExamples();
startPuzzle();
