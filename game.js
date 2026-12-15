"use strict";

const boardSize = 12;
const goal = 6;
const presets = {
  trio: { name: "Trio", colors: ["teal", "coral", "violet"], shapes: ["circle", "square", "diamond"] },
  orchard: { name: "Orchard", colors: ["blue", "orange", "magenta"], shapes: ["capsule", "leaf", "arch"] }
};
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

// Each pair has one possible third card. Cache its base-3 ID.
const thirdCardIds = deck.map(first => Uint8Array.from(deck, second =>
  first.features.reduce((id, value, index) =>
    id * 3 + (6 - value - second.features[index]) % 3, 0)
));

function setKey(cards) {
  return cards.map(card => card.id).sort((a, b) => a - b).join(",");
}

function findSets(cards, limit = Infinity) {
  const positions = new Int8Array(deck.length).fill(-1);
  cards.forEach((card, index) => { positions[card.id] = index; });

  const sets = new Set();
  for (let first = 0; first < cards.length - 2; first++) {
    const firstCard = cards[first];
    const thirds = thirdCardIds[firstCard.id];
    for (let second = first + 1; second < cards.length - 1; second++) {
      const secondCard = cards[second];
      const third = positions[thirds[secondCard.id]];
      if (third > second) sets.add(setKey([firstCard, secondCard, cards[third]]));
      if (sets.size >= limit) return sets;
    }
  }
  return sets;
}

function orderCards(cards) {
  return cards.sort(({ features: [colorA, shapeA, fillA, countA] },
    { features: [colorB, shapeB, fillB, countB] }) =>
    countA - countB || fillA - fillB || colorA - colorB || shapeA - shapeB
  );
}

function generatePuzzle(previous = [], random = Math.random) {
  const previousKey = setKey(previous);
  const pool = [...deck];
  for (let attempt = 0; attempt < 128; attempt++) {
    for (let index = 0; index < boardSize; index++) {
      const swap = index + Math.floor(random() * (pool.length - index));
      [pool[index], pool[swap]] = [pool[swap], pool[index]];
    }

    const cards = pool.slice(0, boardSize);
    if (setKey(cards) === previousKey) continue;
    const solutions = findSets(cards, goal + 1);
    if (solutions.size === goal) return { cards, solutions };
  }

  // Both fallback boards contain exactly six sets and differ from each other.
  const fallbackIds = [
    [56, 24, 10, 62, 5, 40, 79, 6, 59, 31, 69, 25],
    [11, 76, 28, 57, 17, 79, 4, 33, 68, 27, 8, 58]
  ];
  const cards = fallbackIds.map(ids => ids.map(id => deck[id]))
    .find(candidate => setKey(candidate) !== previousKey);
  return { cards, solutions: findSets(cards) };
}

function dealDeckBoard(cards, stock) {
  cards.push(...stock.splice(0, Math.max(0, boardSize - cards.length)));
  let solutions = findSets(cards);
  while (solutions.size === 0 && stock.length > 0) {
    cards.push(...stock.splice(0, 3));
    solutions = findSets(cards);
  }
  return solutions;
}

function advanceDeckBoard(cards, trio, stock) {
  const slots = cards.map(card => trio.includes(card) ? null : card);
  const replacements = stock.splice(0, Math.max(0, boardSize - (cards.length - trio.length)));
  for (let index = 0; index < slots.length && replacements.length; index++) {
    if (!slots[index]) slots[index] = replacements.shift();
  }

  // When slots cannot be refilled, move only trailing cards into the gaps.
  for (let index = 0; index < slots.length; index++) {
    if (slots[index]) continue;
    while (slots.length > index && !slots[slots.length - 1]) slots.pop();
    if (index < slots.length) slots[index] = slots.pop();
  }
  return { cards: slots, solutions: dealDeckBoard(slots, stock) };
}

function startDeckRun(order) {
  if (!order) {
    order = [...deck];
    for (let index = order.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [order[index], order[swap]] = [order[swap], order[index]];
    }
  }
  const cards = [];
  const stock = [...order];
  const solutions = dealDeckBoard(cards, stock);
  return { order, cards, stock, solutions };
}

function localDateKey(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

const shortDateLabel = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
});

function formatPuzzleDate(dateKey) {
  return shortDateLabel.format(new Date(dateKey));
}

// Keep this seed and deal algorithm stable so past daily boards stay playable.
function dailyPuzzle(dateKey) {
  let seed = 2166136261;
  for (const character of `trio-daily-v1:${dateKey}`) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 16777619);
  }
  const random = () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let value = Math.imul(seed ^ (seed >>> 15), seed | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
  return generatePuzzle([], random);
}

const gameContent = document.querySelector(".game-content");
const board = document.querySelector("#cards");
const puzzleBoard = document.querySelector("#puzzle-board");
const confetti = document.querySelector("#confetti");
const calendar = document.querySelector("#calendar");
const calendarDays = document.querySelector("#calendar-days");
const calendarMonth = document.querySelector("#calendar-month");
const calendarNext = document.querySelector("#calendar-next");
const openCalendar = document.querySelector("#open-calendar");
const modeSwitch = document.querySelector(".mode-switch");
const modeDetails = document.querySelector("#mode-details");
const foundPanel = document.querySelector("#found-panel");
const puzzleMode = document.querySelector("#puzzle-mode");
const newPuzzle = document.querySelector("#new-puzzle");
const replayPuzzle = document.querySelector("#replay-puzzle");
const score = document.querySelector("#score");
const status = document.querySelector("#status");
const hint = document.querySelector("#hint");
const sound = document.querySelector("#sound");
const solvedSets = document.querySelector("#solved-sets");

let puzzle;
let activeDate;
let dailyDate = localDateKey();
let mode = "daily";
const sessions = new Map();
let displayedMonth;
let dealing = false;
const selected = new Map();
const found = new Set();
const feedback = new WeakMap();
let hintKey;
let hintPulse;

function announce(message) {
  status.textContent = message;
}

function readStorage(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

const savedPreset = readStorage("trio-preset", "trio");
let activePreset = Object.hasOwn(presets, savedPreset) ? presets[savedPreset] : presets.trio;

const cheatHotkey = document.querySelector("#cheat-hotkey");
cheatHotkey.checked = readStorage("trio-cheat-hotkey", false) === true;
cheatHotkey.addEventListener("change", () => {
  writeStorage("trio-cheat-hotkey", cheatHotkey.checked);
});

document.addEventListener("keydown", event => {
  if (!cheatHotkey.checked || document.querySelector("dialog[open]") ||
      dealing || isComplete() || event.defaultPrevented || event.repeat || event.isComposing ||
      event.ctrlKey || event.altKey || event.metaKey || event.key.toLowerCase() !== "s" ||
      event.target.closest?.("input, textarea, select, [contenteditable]")) return;

  const key = [...puzzle.solutions].find(solution => !found.has(solution));
  if (!key) return;
  event.preventDefault();
  for (const button of selected.values()) button.setAttribute("aria-pressed", "false");
  selected.clear();
  updateBlockedCard();
  const ids = key.split(",").map(Number);
  puzzle.cards.forEach((card, index) => {
    if (ids.includes(card.id)) chooseCard(card, board.children[index]);
  });
});

const progressKey = "trio-daily-v1-progress";
const dailyProgress = readStorage(progressKey, {});
function saveProgress() {
  if (!activeDate) return;
  dailyProgress[activeDate] = {
    sets: [...found],
    completed: found.size === goal || Boolean(dailyProgress[activeDate]?.completed)
  };
  writeStorage(progressKey, dailyProgress);
}

const savePrefix = "TRIO1.";
const maxSaveLength = 1000000;
const saveText = document.querySelector("#save-string");
const saveStatus = document.querySelector("#save-status");

function exportDailyProgress() {
  return savePrefix + btoa(JSON.stringify(dailyProgress));
}

function decodeDailyProgress(text) {
  const input = text.trim();
  if (!input.startsWith(savePrefix)) throw new Error("This is not a supported Trio save.");
  if (input.length > maxSaveLength) throw new Error("This save is too large.");

  const records = JSON.parse(atob(input.slice(savePrefix.length)));
  if (!records || typeof records !== "object" || Array.isArray(records)) throw new Error("Invalid save.");

  for (const [date, record] of Object.entries(records)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0, 10) !== date || !record ||
        typeof record.completed !== "boolean" || !Array.isArray(record.sets) ||
        record.sets.length > goal || new Set(record.sets).size !== record.sets.length) {
      throw new Error("Invalid progress in this save.");
    }
    if (record.sets.length) {
      const { solutions } = dailyPuzzle(date);
      if (!record.sets.every(key => solutions.has(key))) {
        throw new Error("This save contains a set that does not belong to its Daily puzzle.");
      }
    }
  }
  return records;
}

function mergeDailyProgress(records) {
  for (const [date, record] of Object.entries(records)) {
    const existing = dailyProgress[date];
    const sets = [...new Set([...(existing?.sets ?? []), ...record.sets])];
    dailyProgress[date] = {
      sets,
      completed: Boolean(existing?.completed || record.completed || sets.length === goal)
    };
  }
}

document.querySelector("#export-save").addEventListener("click", () => {
  saveText.value = exportDailyProgress();
  saveStatus.textContent = "Save string generated.";
});

document.querySelector("#download-save").addEventListener("click", () => {
  const url = URL.createObjectURL(new Blob([exportDailyProgress()], { type: "text/plain" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "trio-daily-save.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.querySelector("#copy-save").addEventListener("click", async () => {
  if (!saveText.value.trim()) saveText.value = exportDailyProgress();
  try {
    await navigator.clipboard.writeText(saveText.value);
    saveStatus.textContent = "Save string copied.";
  } catch {
    saveText.focus();
    saveText.select();
    saveStatus.textContent = "Text selected. Use your browser’s Copy command.";
  }
});

document.querySelector("#open-save").addEventListener("change", async event => {
  const input = event.target;
  const file = input.files[0];
  if (!file) return;
  try {
    if (file.size > maxSaveLength) throw new Error("This save is too large.");
    saveText.value = await file.text();
    saveStatus.textContent = "File loaded. Select Import progress to apply it.";
  } catch {
    saveStatus.textContent = file.size > maxSaveLength ? "This save is too large." : "Could not read the save file.";
  } finally {
    input.value = "";
  }
});

document.querySelector("#import-save").addEventListener("click", () => {
  if (dealing) {
    saveStatus.textContent = "Wait for the board to finish changing, then try again.";
    return;
  }
  let records;
  try {
    records = decodeDailyProgress(saveText.value);
  } catch (error) {
    saveStatus.textContent = error instanceof SyntaxError || error.name === "InvalidCharacterError"
      ? "Could not read this Trio save." : error.message;
    return;
  }

  mergeDailyProgress(records);
  const saved = writeStorage(progressKey, dailyProgress);
  if (mode === "daily" && Object.hasOwn(records, activeDate)) startPuzzle(puzzle);
  saveStatus.textContent = saved ? "Daily progress imported." :
    "Progress imported for this visit. Browser storage is unavailable.";
});

function isComplete() {
  return mode === "deck" ? puzzle.solutions.size === 0 : found.size === goal;
}

function updateProgress() {
  score.textContent = `(${found.size} / ${goal})`;
  hint.disabled = isComplete();
  replayPuzzle.disabled = found.size === 0;
  if (mode === "deck") {
    puzzleMode.textContent = isComplete()
      ? `Run complete · ${found.size} sets · ${puzzle.cards.length} left on the table`
      : `${found.size} sets · ${puzzle.stock.length} cards in deck`;
  }
}

function updateModeControls() {
  modeDetails.hidden = mode === "free";
  openCalendar.hidden = mode !== "daily";
  newPuzzle.hidden = mode === "daily";
  newPuzzle.title = mode === "deck" ? "New deck run" : "New puzzle";
  replayPuzzle.title = mode === "deck" ? "Restart deck run" : "Restart puzzle";
  newPuzzle.setAttribute("aria-label", newPuzzle.title);
  replayPuzzle.setAttribute("aria-label", replayPuzzle.title);
  foundPanel.hidden = mode === "deck";
  if (mode === "daily") puzzleMode.textContent = formatPuzzleDate(activeDate);
}

let audio;
let audioOutput;
let soundEnabled = readStorage("trio-sound", true) !== false;

function updateSoundButton() {
  sound.setAttribute("aria-pressed", String(soundEnabled));
  sound.title = soundEnabled ? "Mute sound" : "Unmute sound";
  if (audioOutput) audioOutput.gain.value = Number(soundEnabled);
}

updateSoundButton();
sound.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  updateSoundButton();
  writeStorage("trio-sound", soundEnabled);
});

function playSetSound(complete) {
  if (!soundEnabled || !window.AudioContext) return;
  if (!audio) {
    audio = new AudioContext();
    audioOutput = audio.createGain();
    audioOutput.connect(audio.destination);
  }
  if (audio.state === "suspended") audio.resume().catch(() => {});

  const pitches = complete ? [523, 659, 784, 1046] : [784, 1046];
  const spacing = complete ? 0.13 : 0.085;
  const start = audio.currentTime + 0.02;
  pitches.forEach((pitch, index) => {
    const now = start + index * spacing;
    const tone = audio.createOscillator();
    const volume = audio.createGain();
    tone.type = complete ? "triangle" : "sine";
    tone.frequency.value = pitch;
    volume.gain.setValueAtTime(0.001, now);
    volume.gain.exponentialRampToValueAtTime(0.14, now + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    tone.connect(volume).connect(audioOutput);
    tone.start(now);
    tone.stop(now + 0.31);
  });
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

function resetHint() {
  hintKey = undefined;
  hintPulse?.cancel();
  hintPulse = undefined;
}

hint.addEventListener("click", () => {
  if (dealing || hint.disabled) return;
  hintKey ??= [...puzzle.solutions].find(key => !found.has(key));
  const targets = hintKey.split(",").map(Number);
  const index = puzzle.cards.findIndex(card => targets.includes(card.id));
  const button = board.children[index];
  hintPulse?.cancel();

  const halo = { outline: "3px solid #a86b00", outlineOffset: "-4px" };
  const clear = { ...halo, outlineColor: "transparent" };
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  hintPulse = button.animate(reducedMotion ? [halo, halo] : [
    clear,
    { ...halo, offset: 0.18 },
    { ...clear, offset: 0.38 },
    { ...halo, offset: 0.58 },
    clear
  ], { duration: reducedMotion ? 900 : 1150, easing: "ease-out" });
  announce(`Hint: card ${index + 1} is part of a set.`);
});

function updateBlockedCard() {
  const pair = [...selected.keys()];
  puzzle.cards.forEach((card, index) => {
    const choice = board.children[index];
    const blocked = pair.length === 2 && !selected.has(card) &&
      found.has(setKey([...pair, card]));
    choice.classList.toggle("already-solved", blocked);
    choice.setAttribute("aria-disabled", String(blocked || isComplete()));
  });
}

function flashResult(buttons, correct) {
  const ring = correct ? "#218446" : "#d13745";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const visible = { boxShadow: `inset 0 0 0 3px ${ring}, 0 2px 0 #d5d5d5` };
  const frames = reducedMotion ? [visible, visible] : [
    visible,
    { ...visible, offset: 0.35 },
    { boxShadow: "inset 0 0 0 3px transparent, 0 2px 0 #d5d5d5" }
  ];

  for (const button of buttons) {
    feedback.get(button)?.cancel();
    feedback.set(button, button.animate(frames, { duration: 750, easing: "ease-out" }));
  }
}

function chooseCard(card, button) {
  if (dealing || button.getAttribute("aria-disabled") === "true") return;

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
    saveProgress();
    if (key === hintKey) resetHint();
    if (mode === "deck") {
      finishDeckTurn(trio);
      return;
    }
    showSolvedSet(trio);
    updateProgress();
    const complete = found.size === goal;
    playSetSound(complete);
    if (complete) celebrateCompletion();
    announce(complete ? "Puzzle solved! You found all six sets." :
      `Set found. ${found.size} of ${goal}.`);
  }
  updateBlockedCard();
}

function finishDeckTurn(trio) {
  const buttons = new Map(puzzle.cards.map((card, index) => [card, board.children[index]]));
  const { cards: remaining, solutions } = advanceDeckBoard(puzzle.cards, trio, puzzle.stock);
  const complete = solutions.size === 0;
  playSetSound(complete);
  dealing = true;
  board.inert = true;

  setTimeout(() => {
    puzzle.cards = remaining;
    puzzle.solutions = solutions;
    board.replaceChildren(...remaining.map((card, index) => {
      const button = buttons.get(card);
      if (!button) return makeCard(card, index);
      if (Number(button.dataset.cardIndex) !== index) renderCard(button, card, index);
      return button;
    }));
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      remaining.forEach((card, index) => {
        if (!buttons.has(card)) board.children[index].animate(
          [{ opacity: 0.3 }, { opacity: 1 }], { duration: 200, easing: "ease-out" }
        );
      });
    }
    updateBlockedCard();
    updateProgress();
    dealing = false;
    board.inert = false;
    if (complete) celebrateCompletion();
    announce(complete ? `Deck run complete. ${found.size} sets found.` : `Set found. ${found.size} so far.`);
  }, 420);
}

function showSolvedSet(trio, animate = true) {
  const row = solvedSets.children[found.size - 1];
  for (const card of orderCards([...trio])) {
    const preview = document.createElement("span");
    preview.className = "card-face preview";
    preview.setAttribute("role", "img");
    renderCard(preview, card, puzzle.cards.indexOf(card));
    row.append(preview);
  }

  row.removeAttribute("aria-hidden");
  row.classList.add("filled");
  if (animate) row.classList.add("reveal");
}

function renderCard(element, card, index, { colors, shapes } = activePreset) {
  element.replaceChildren();
  const numbered = index !== undefined;
  if (numbered) {
    element.dataset.cardIndex = index;
    element.dataset.cardId = card.id;
  }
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

function startPuzzle(nextPuzzle, cardsAlreadyRendered = false, restore = true, savedSession = []) {
  puzzle = nextPuzzle;
  selected.clear();
  found.clear();
  solvedSets.replaceChildren(...Array.from({ length: goal }, () => {
    const slot = document.createElement("li");
    slot.setAttribute("aria-hidden", "true");
    return slot;
  }));
  confetti.replaceChildren();
  if (!cardsAlreadyRendered) board.replaceChildren(...puzzle.cards.map(makeCard));
  const savedSets = restore ? (activeDate ? dailyProgress[activeDate]?.sets : savedSession) : [];
  if (Array.isArray(savedSets)) {
    for (const key of savedSets) {
      if (mode !== "deck" && !puzzle.solutions.has(key)) continue;
      found.add(key);
      if (mode !== "deck") {
        const ids = key.split(",").map(Number);
        showSolvedSet(puzzle.cards.filter(card => ids.includes(card.id)), false);
      }
    }
  }
  puzzleBoard.classList.toggle("complete", isComplete());
  updateBlockedCard();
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
    renderCard(element, deck[Number(element.dataset.cardId)], index);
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
    writeStorage("trio-preset", key);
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

document.querySelector("#home").addEventListener("click", () => window.scrollTo(0, 0));
for (const button of document.querySelectorAll("[data-dialog]")) {
  const dialog = document.getElementById(button.dataset.dialog);
  button.addEventListener("click", () => dialog.showModal());
}

for (const dialog of document.querySelectorAll("dialog.overlay")) {
  function onBackdrop(event) {
    const bounds = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom);
  }

  let startedOutside = false;
  dialog.addEventListener("pointerdown", event => { startedOutside = onBackdrop(event); });
  dialog.addEventListener("click", event => {
    if (startedOutside && onBackdrop(event)) dialog.close();
    startedOutside = false;
  });
}

async function transitionGame(update) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }

  dealing = true;
  board.inert = true;
  const outgoing = gameContent.animate(
    [{ opacity: 1 }, { opacity: 0.15 }], { duration: 100, easing: "ease-in", fill: "forwards" }
  );
  try {
    await outgoing.finished.catch(() => {});
    update();
    const incoming = gameContent.animate([
      { opacity: 0.15, transform: "translateY(3px)" },
      { opacity: 1, transform: "none" }
    ], { duration: 175, easing: "ease-out" });
    outgoing.cancel();
    await incoming.finished.catch(() => {});
  } finally {
    outgoing.cancel();
    board.inert = false;
    dealing = false;
  }
}

async function animateDeal(nextPuzzle) {
  const first = board.firstElementChild;
  const { columnGap, rowGap } = getComputedStyle(board);
  const columnWidth = first.offsetWidth + parseFloat(columnGap);
  const rowHeight = first.offsetHeight + parseFloat(rowGap);
  const positions = Array.from(board.children, (card, index) => ({
    card,
    index,
    column: Math.round((card.offsetLeft - first.offsetLeft) / columnWidth),
    row: Math.round((card.offsetTop - first.offsetTop) / rowHeight)
  }));

  const transitions = await Promise.allSettled(positions.map(async ({ card, index, column, row }) => {
    const outgoing = card.animate([
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "translateY(-6px) scale(.96)" }
    ], { duration: 125, delay: column * 70 + row * 38, easing: "ease-in", fill: "forwards" });

    await outgoing.finished;
    const incoming = makeCard(nextPuzzle.cards[index], index);
    card.replaceWith(incoming);
    await incoming.animate([
      { opacity: 0, transform: "translateY(7px) scale(.96)" },
      { opacity: 1, transform: "translateY(-5px)", offset: 0.62 },
      { opacity: 1, transform: "none" }
    ], { duration: 245, easing: "ease-out" }).finished;
  }));

  return transitions.every(transition => transition.status === "fulfilled");
}

async function replacePuzzle(nextPuzzle, dateKey) {
  activeDate = dateKey;
  if (dateKey) dailyDate = dateKey;
  resetHint();
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    startPuzzle(nextPuzzle);
  } else {
    dealing = true;
    board.inert = true;
    newPuzzle.setAttribute("aria-disabled", "true");
    const foundExit = foundPanel.animate(
      [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: "ease-in", fill: "forwards" }
    );
    const saved = dateKey ? dailyProgress[dateKey]?.sets : [];
    const restoredCount = new Set(Array.isArray(saved) ? saved.filter(key => nextPuzzle.solutions.has(key)) : []).size;
    puzzleBoard.classList.toggle("complete", restoredCount === goal);
    try {
      startPuzzle(nextPuzzle, await animateDeal(nextPuzzle));
      foundPanel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 190, easing: "ease-out" });
    } finally {
      foundExit.cancel();
      dealing = false;
      board.inert = false;
      newPuzzle.removeAttribute("aria-disabled");
    }
  }
  updateModeControls();
  announce(dateKey ? `Daily puzzle for ${formatPuzzleDate(dateKey)} ready.` : "Free Play puzzle ready.");
}

const monthLabel = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" });
const dayLabel = new Intl.DateTimeFormat(undefined, { dateStyle: "long" });

function renderCalendar() {
  const today = localDateKey();
  const year = displayedMonth.getFullYear();
  const month = displayedMonth.getMonth();
  const blanks = (displayedMonth.getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: blanks }, () => document.createElement("span"));

  calendarMonth.textContent = monthLabel.format(displayedMonth);
  calendarNext.disabled = localDateKey(displayedMonth).slice(0, 7) >= today.slice(0, 7);
  for (let day = 1; day <= days; day++) {
    const date = new Date(year, month, day);
    const key = localDateKey(date);
    const complete = Boolean(dailyProgress[key]?.completed);
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = day;
    button.disabled = key > today;
    button.classList.toggle("day-complete", complete);
    const progress = complete ? " · Completed" : dailyProgress[key]?.sets?.length ? " · In progress" : "";
    button.setAttribute("aria-label", dayLabel.format(date) + progress);
    if (key === today) button.setAttribute("aria-current", "date");
    if (key === activeDate) button.classList.add("day-selected");
    button.addEventListener("click", () => {
      if (dealing || key > localDateKey()) return;
      calendar.close();
      if (key !== activeDate) replacePuzzle(dailyPuzzle(key), key);
    });
    cells.push(button);
  }
  calendarDays.replaceChildren(...cells);
}

openCalendar.addEventListener("click", () => {
  if (dealing) return;
  const [year, month] = (activeDate ?? localDateKey()).split("-").map(Number);
  displayedMonth = new Date(year, month - 1, 1);
  renderCalendar();
  calendar.showModal();
});

function shiftMonth(amount) {
  displayedMonth.setMonth(displayedMonth.getMonth() + amount);
  renderCalendar();
}

document.querySelector("#calendar-prev").addEventListener("click", () => shiftMonth(-1));
calendarNext.addEventListener("click", () => {
  if (!calendarNext.disabled) shiftMonth(1);
});
modeSwitch.addEventListener("change", event => {
  const choice = event.target.value;
  if (dealing) {
    modeSwitch.querySelector(`[value="${mode}"]`).checked = true;
    return;
  }
  if (choice === mode) return;

  transitionGame(() => {
    if (mode !== "daily") sessions.set(mode, { puzzle, sets: [...found] });
    mode = choice;
    modeSwitch.querySelector(`[value="${mode}"]`).checked = true;
    activeDate = mode === "daily" ? dailyDate : undefined;
    const saved = sessions.get(mode);
    const next = activeDate ? dailyPuzzle(activeDate) : saved?.puzzle ??
      (mode === "deck" ? startDeckRun() : generatePuzzle());
    updateModeControls();
    startPuzzle(next, false, true, saved?.sets);
  });
});

newPuzzle.addEventListener("click", () => {
  if (dealing || mode === "daily") return;
  if (mode === "deck") transitionGame(() => startPuzzle(startDeckRun()));
  else replacePuzzle(generatePuzzle(puzzle.cards));
});
replayPuzzle.addEventListener("click", () => {
  if (dealing || found.size === 0) return;
  startPuzzle(mode === "deck" ? startDeckRun(puzzle.order) : puzzle, false, false);
  saveProgress();
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    board.animate([
      { opacity: 0.6, transform: "scale(.985)" },
      { opacity: 1, transform: "none" }
    ], { duration: 260, easing: "ease-out" });
  }
  board.firstElementChild.focus({ preventScroll: true });
  announce(mode === "deck" ? "Same deck ready to play again." : "Same puzzle ready to play again.");
});

renderExamples();
activeDate = dailyDate;
updateModeControls();
startPuzzle(dailyPuzzle(activeDate));
