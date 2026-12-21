import {
  WIDTH, HEIGHT, PALETTE_HEIGHT, blockTypes, drawBlock, drawLogo, eventOf, iconSvg, labelOf, newBlock, sizeOf, svg,
} from "./blocks.js";
import { cars } from "./cars.js";
import * as model from "./model.js";
import { createMat } from "./mat.js";
import { createPlayer, drawMicrobit } from "./microbit.js";
import { fromHash, hasProgram, pageFor, toLink } from "./link.js";
import {
  LEVELS, drawSmall, onOtherTab, readCar, readLanguage, readLevel, readPrograms, readSlot,
  writeCar, writeLanguage, writeLevel, writeProgram, writeSlot,
} from "./programs.js";
import { sendProgram } from "./send.js";
import { createSensors } from "./sensors.js";
import { playSound } from "./sounds.js";
import { languages, pickLanguage, setLanguage, t, tooltip } from "./texts.js";

const UNDO_STEPS = 50;
const $ = (id) => document.getElementById(id);
const area = $("area");
const rowsView = $("rows");

const programs = readPrograms();
const undoOfSlot = programs.map(() => []);
let slot = readSlot();
let state = programs[slot];
let undoSteps = undoOfSlot[slot];
let drag = null;

// The pictures of the page that are not on blocks.
for (const element of document.querySelectorAll("[data-icon]")) {
  element.replaceChildren(iconSvg(element.dataset.icon, element.dataset.message));
}

// ---------- Tooltips ----------

const names = new WeakMap(); // element -> its English text, or a function that makes the text

// Gives an element its tooltip and its name for screen readers.
function name(element, say) {
  names.set(element, say);
  const text = typeof say === "function" ? say() : t(say);
  element.setAttribute("aria-label", text);
  if (element.tagName === "DIALOG") return; // its tooltip would appear everywhere inside
  if (element instanceof SVGElement) {
    if (!element.querySelector(":scope > title")) element.prepend(svg("title"));
    element.querySelector(":scope > title").textContent = tooltip(text);
  } else {
    element.title = tooltip(text);
  }
}

function useLanguage(code) {
  setLanguage(code);
  document.documentElement.lang = code;
  for (const element of document.querySelectorAll("[aria-label]")) {
    if (names.has(element)) name(element, names.get(element));
  }
  if ($("model").options.length) $("model").options[0].text = t(cars[0][1]);
}
useLanguage(readLanguage() || pickLanguage(navigator.languages));
for (const element of document.querySelectorAll("[aria-label]")) name(element, element.getAttribute("aria-label"));
for (const button of document.querySelectorAll("#moves [data-message]")) {
  name(button, () => t("{}: {}", t("Receive message"), t(button.dataset.message)));
}

// ---------- Drawing ----------

const drawn = new Map(); // block id -> element

// `ghosts` are the blocks that are still being dragged: they mark the gap.
function render(shown = state, ghosts = new Set()) {
  const seen = new Set();
  let right = 0;
  let bottom = 0;
  for (const row of shown.rows) {
    const loose = !model.isScript(row);
    for (const { block, x, y } of model.layout(row)) {
      seen.add(block.id);
      let element = drawn.get(block.id);
      if (!element) {
        element = svg("g", { class: "block" });
        element.dataset.id = block.id;
        element.dataset.type = block.type;
        if (blockTypes[block.type].choices) {
          element.setAttribute("tabindex", 0);
          element.setAttribute("role", "button");
        }
        drawn.set(block.id, element);
        rowsView.append(element);
      }
      const look = `${block.value} ${sizeOf(block)}`;
      if (element.dataset.look !== look) {
        element.dataset.look = look;
        element.replaceChildren(...drawBlock(block).children);
        name(element, () => labelOf(block));
      }
      element.style.transform = `translate(${row.x + x}px, ${row.y + y}px)`;
      element.classList.toggle("loose", loose);
      element.classList.toggle("ghost", ghosts.has(block.id));
    }
    right = Math.max(right, row.x + model.rowWidth(row));
    bottom = Math.max(bottom, row.y + model.rowHeight(row));
  }
  for (const [id, element] of drawn) {
    if (seen.has(id)) continue;
    element.remove();
    drawn.delete(id);
  }
  rowsView.style.width = `${right + WIDTH}px`;
  rowsView.style.height = `${bottom + HEIGHT / 2}px`;
  $("undo").disabled = undoSteps.length === 0;
  // Programs for the car get the play mat. Not while dragging, so that nothing jumps.
  if (!drag) {
    const withCar = shown.rows.filter(model.isScript).some(model.needsCar);
    document.body.classList.toggle("with-car", withCar);
  }
  // Shaking, tilting and light are only offered when a script needs them.
  const needed = shown.rows.filter(model.isScript).flatMap((row) => [
    eventOf(row.blocks[0]),
    ...model.allBlocks(row).filter((b) => blockTypes[b.type].senses).map((b) => `sensor:${b.value}`),
  ]);
  if (!drag) {
    const withLogo = needed.some((event) => event.endsWith("Logo"));
    microbit.strip(document.body.classList.contains("with-car"), withLogo);
  }
  for (const [button, own] of controls) {
    if (moves.includes(button)) button.hidden = !own.some((event) => needed.includes(event));
  }
  if (!drag && sensors.light && !needed.includes(`sensor:${sensors.light}`)) setLight(null);
}

function change(next) {
  if (model.save(next) !== model.save(state)) {
    undoSteps = [...undoSteps, state].slice(-UNDO_STEPS);
    state = next;
    writeProgram(slot, state);
    if (!state.rows.length) openTab("start");
  }
  render();
}

// ---------- Playing ----------

const microbit = drawMicrobit();
$("microbit").append(microbit.board);
for (const [button, element] of Object.entries(microbit.buttons)) {
  name(element, button === "Logo" ? button : () => t("Button {}", button));
}
const mat = createMat();
$("mat").append(mat.view);
const sensors = createSensors(mat);
const moves = [...$("moves").children]; // shake, tilt and light
// What a child can press to make events happen: [element, events]
const controls = [
  ...Object.entries(microbit.buttons).map(([name, button]) => [button, [`onButton:${name}`, `whileHeld:${name}`, `sensor:Button${name}`]]),
  ...moves.map((button) => [button, button.dataset.events.split(" ")]),
];
// Lets an envelope fly off the micro:bit.
function flyAway(color) {
  const letter = document.createElement("div");
  letter.className = "letter-sent";
  letter.dataset.message = color;
  letter.append(iconSvg("letter", color));
  const box = microbit.board.getBoundingClientRect();
  letter.style.left = `${(box.left + box.right) / 2}px`;
  letter.style.top = `${(box.top + box.bottom) / 2}px`;
  document.body.append(letter);
  const way = [{ transform: "translate(-50%, -50%)" }, { transform: "translate(-50%, -190px) scale(0.6)", opacity: 0 }];
  letter.animate(way, { duration: 900, easing: "ease-in" }).finished.finally(() => letter.remove());
}

const fillings = new Map(); // block id -> animation of a block that fills up
const player = createPlayer(microbit, mat, sensors, {
  // Like a real micro:bit: arrows only when no car is chosen.
  showsArrows: () => !car.model,
  // As on real ones, this micro:bit does not get its own messages.
  sent: flyAway,
  waiting(ids, events) {
    for (const [id, element] of drawn) element.classList.toggle("waiting", ids.includes(id));
    mat.view.classList.toggle("wants-wall", events.includes("sensor:Wall"));
    mat.view.classList.toggle("wants-line", events.some((event) => event.startsWith("sensor:Line")));
    for (const [button, own] of controls) {
      button.classList.toggle("waiting", own.some((event) => events.includes(event)));
    }
  },
  running(id, on, time) {
    drawn.get(id)?.classList.toggle("running", on);
    fillings.get(id)?.cancel();
    fillings.delete(id);
    const filling = on && time && drawn.get(id)?.querySelector(".filling");
    if (filling) {
      const steps = { clipPath: ["inset(0 100% 0 0)", "inset(0 0% 0 0)"] };
      fillings.set(id, filling.animate(steps, { duration: time, fill: "forwards" }));
    }
  },
  ended() {
    for (const element of drawn.values()) element.classList.remove("running");
    for (const filling of fillings.values()) filling.cancel();
    fillings.clear();
    $("play").textContent = "▶️";
    name($("play"), "Play");
  },
});

function wiggle(element) {
  element.classList.remove("wiggle");
  void element.getBoundingClientRect(); // restarts the animation
  element.classList.add("wiggle");
  setTimeout(() => element.classList.remove("wiggle"), 1000);
}

// Nothing can start: show the blocks that begin a script.
function showCaps() {
  openTab("start");
  for (const button of $("shelf").children) if (!button.hidden) wiggle(button);
}

$("play").onclick = () => {
  if (player.isPlaying()) return player.stop();
  if (player.play(state)) {
    if (player.isPlaying()) {
      $("play").textContent = "⏹️";
      name($("play"), "Stop");
    }
  } else {
    showCaps();
  }
};

const LONG_PRESS = 1000;

async function trigger(event) {
  if (!(await player.trigger(event))) wiggle($("play"));
}
for (const [name, button] of Object.entries(microbit.buttons)) {
  let downSince = 0;
  const down = () => {
    downSince = performance.now();
    sensors.press(name, true);
    player.hold(name, true);
  };
  const up = () => {
    sensors.press(name, false);
    player.hold(name, false);
  };
  button.addEventListener("pointerdown", (event) => event.button === 0 && down());
  for (const type of ["pointerup", "pointercancel", "blur"]) window.addEventListener(type, up);
  // A long press on a tablet must not open a menu.
  button.addEventListener("contextmenu", (event) => event.preventDefault());
  button.addEventListener("click", () => {
    // On a micro:bit a long press does not count as "pressed". Here that only matters
    // when the same button also has a "while held" script.
    const long = performance.now() - downSince >= LONG_PRESS;
    if (!(long && player.hasScriptFor(`whileHeld:${name}`))) trigger(`onButton:${name}`);
  });
  button.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (event.repeat) return;
    down();
    trigger(`onButton:${name}`);
  });
  button.addEventListener("keyup", up);
  button.addEventListener("blur", up);
}
// Dark and bright stay until they are tapped again.
function setLight(light) {
  sensors.light = light;
  document.body.dataset.light = light ?? "";
  for (const button of moves) {
    if (button.dataset.light) button.setAttribute("aria-pressed", button.dataset.light === light);
  }
}
setLight(null);
for (const button of moves) {
  const { light, events } = button.dataset;
  const [event] = events.split(" ");
  button.onclick = () => {
    if (light) return setLight(sensors.light === light ? null : light);
    if (event === "onShake") sensors.shake();
    // A message moves nothing.
    if (!event.startsWith("onMessage")) microbit.move(event);
    trigger(event);
  };
}

// ---------- Choosing on a block ----------

let choosing = null; // id of the block whose choices are shown
let openedAt = ""; // how far the area was scrolled at that time
const scrolledTo = () => `${area.scrollLeft} ${area.scrollTop}`;
let justClosed = null; // a second tap on the same block only closes them

function closeChoices() {
  choosing = null;
  $("choices").hidden = true;
}

function openChoices(blockId) {
  const block = state.rows.flatMap(model.allBlocks).find((b) => b.id === blockId);
  const { choices } = blockTypes[block.type];
  if (!choices) return;
  choosing = blockId;
  openedAt = scrolledTo();
  // The sensors of the car are only offered when there is one.
  const offered = choices.filter((choice) => !choice.car || car.on || choice.value === block.value);
  const buttons = offered.map(({ value, icon, picture, text, logo, label, part }) => {
    const button = document.createElement("button");
    if (icon || picture) button.append(iconSvg(icon ?? picture, value));
    if (text) button.append(text);
    if (logo) button.append(svg("svg", { viewBox: "-20 -13 40 26" }, drawLogo()));
    name(button, () => t(label, part));
    button.setAttribute("aria-pressed", value === block.value);
    button.onclick = () => {
      player.stop();
      change(model.setValue(state, blockId, value));
      closeChoices();
      drawn.get(blockId).focus({ preventScroll: true });
      if (block.type === "sound") playSound(value);
    };
    return button;
  });
  const row = $("choices");
  row.replaceChildren(...buttons);
  row.hidden = false;
  // Above the block, or below its first line when there is no room. Never outside the window.
  const box = drawn.get(blockId).querySelector(".shape").getBoundingClientRect();
  const field = drawn.get(blockId).querySelector(".field").getBoundingClientRect();
  const left = (field.left + field.right - row.offsetWidth) / 2;
  const above = box.top - row.offsetHeight - 10;
  row.style.left = `${Math.max(8, Math.min(left, innerWidth - row.offsetWidth - 8))}px`;
  row.style.top = `${above < 8 ? box.top + HEIGHT + 10 : above}px`;
}

document.addEventListener("pointerdown", (event) => {
  justClosed = null;
  if (choosing === null || event.target.closest("#choices")) return;
  justClosed = choosing;
  closeChoices();
});
rowsView.addEventListener("keydown", (event) => {
  const block = event.target.closest(".block");
  if (!block || (event.key !== "Enter" && event.key !== " ")) return;
  event.preventDefault();
  openChoices(Number(block.dataset.id));
  $("choices").querySelector("[aria-pressed=true]").focus();
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || choosing === null) return;
  drawn.get(choosing).focus({ preventScroll: true });
  closeChoices();
});
// Browsers report scrolling a little late, perhaps only after the choices were opened.
area.addEventListener("scroll", () => scrolledTo() !== openedAt && closeChoices());
window.addEventListener("resize", closeChoices);

// ---------- Sending to a real micro:bit ----------

const RESULT_TIME = 3000;

// The text is for adults and screen readers. Children see the colour ring, a tick or a cross.
function showSending(look, say) {
  const button = $("send");
  button.classList.remove("busy", "done", "failed");
  if (look) button.classList.add(look);
  button.disabled = !!look;
  button.style.setProperty("--part", 0);
  name(button, say);
}

$("send").onclick = async () => {
  const program = { ...model.toProgram(state), model: car.model };
  if (!program.scripts.length) return showCaps();
  let text = "Send to micro:bit";
  showSending("busy", "Sending");
  try {
    const sent = await sendProgram(program, (part) => $("send").style.setProperty("--part", part));
    if (!sent) return showSending("", text);
    showSending("done", "Sent");
  } catch (error) {
    console.error(error);
    text = error.code === "unsupported"
      ? "This browser cannot send over USB. Use Chrome or Edge."
      : error.code === "needs-v2" ? "This program needs a micro:bit V2. This one is a V1."
      : () => t("Not sent: {}", error.message);
    showSending("failed", text);
  }
  // After a failure the reason stays in the tooltip until the next try.
  setTimeout(() => showSending("", text), RESULT_TIME);
};

// ---------- Palette, undo ----------

const PALETTE_SCALE = 0.86;

function addByClick(type) {
  player.stop();
  closeChoices();
  const before = new Set(drawn.keys());
  change(model.add(state, type));
  const added = [...drawn.keys()].find((id) => !before.has(id));
  // A script has only one end piece: show the one that is already there.
  if (added === undefined) wiggle(drawn.get(model.lastRow(state).blocks.at(-1).id).querySelector(".shape"));
  drawn.get(added ?? model.lastRow(state).blocks.at(-1).id).scrollIntoView({ block: "nearest", inline: "nearest" });
}

for (const [type, { label, cap, car: ofCar, lanes }] of Object.entries(blockTypes)) {
  const button = document.createElement("button");
  button.dataset.type = type;
  name(button, label);
  const width = lanes ? 160 : 106;
  const picture = svg("svg", { viewBox: `-2 -2 ${width} ${(lanes ? PALETTE_HEIGHT : HEIGHT) + 4}` });
  picture.append(drawBlock(newBlock(type), true));
  button.style.flexBasis = `${(width - 4) * PALETTE_SCALE}px`;
  button.append(picture);
  // Mouse and touch are handled below. This is for the keyboard.
  button.addEventListener("click", (event) => {
    if (event.detail !== 0) return;
    addByClick(type);
    afterAdding(type);
  });
  button.dataset.tab = cap ? "start" : ofCar ? "car" : "microbit";
  $("shelf").append(button);
}

// The level only decides which blocks the palette shows. Blocks of a higher level
// that are already in a program keep working.
let shownLevel = readLevel();
// Only the highest level lets repeats and forks go into each other.
const nesting = () => shownLevel === LEVELS;
const car = readCar();
// An empty program begins with the blocks that start a script.
const tabFor = (program) => (program.rows.length ? "microbit" : "start");
let tab = tabFor(state);
let lastCommands = "microbit"; // the tab to go on with after a start block
function showPalette() {
  if (!car.on) {
    lastCommands = "microbit";
    if (tab === "car") tab = "microbit";
  }
  const hadFocus = $("shelf").contains(document.activeElement);
  for (const button of $("shelf").children) {
    const type = blockTypes[button.dataset.type];
    button.hidden = button.dataset.tab !== tab || (type.level ?? 1) > shownLevel || (!!type.car && !car.on);
  }
  [...$("levels").children].forEach((star, i) => star.setAttribute("aria-pressed", i + 1 === shownLevel));
  for (const button of $("tabs").children) {
    button.setAttribute("aria-pressed", button.dataset.tab === tab);
    button.hidden = button.dataset.tab === "car" && !car.on;
    if (hadFocus && button.dataset.tab === tab) button.focus();
  }
  $("shelf").dataset.tab = tab;
  $("car").setAttribute("aria-pressed", car.on);
  $("model").hidden = !car.on;
}

const SLIDE_TIME = 280;
let sliding;
function openTab(next) {
  if (next === tab) return;
  tab = next;
  if (tab !== "start") lastCommands = tab;
  showPalette();
  // The new blocks slide in, so that it is seen what has changed. Until they are
  // there, a second quick tap must not hit a block that was not meant.
  $("shelf").classList.add("sliding");
  clearTimeout(sliding);
  sliding = setTimeout(() => $("shelf").classList.remove("sliding"), SLIDE_TIME);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const button of $("shelf").children) {
    if (button.hidden) continue;
    button.animate([{ transform: "translateX(-60px)", opacity: 0 }, {}], { duration: SLIDE_TIME, easing: "ease-out" });
  }
}
for (const button of $("tabs").children) button.onclick = () => openTab(button.dataset.tab);
// After a start block, something has to happen: go on with the commands.
const afterAdding = (type) => blockTypes[type].cap && openTab(lastCommands);

$("car").onclick = () => {
  car.on = !car.on;
  writeCar(car);
  showPalette();
};
for (const [id, carName] of cars) $("model").add(new Option(t(carName), id));
$("model").value = car.model;
$("model").onchange = () => {
  car.model = $("model").value;
  writeCar(car);
};
for (const [code, own] of languages) $("language").add(new Option(`🌐 ${own}`, code));
$("language").value = document.documentElement.lang;
$("language").onchange = () => {
  writeLanguage($("language").value);
  useLanguage($("language").value);
};
for (let level = 1; level <= LEVELS; level++) {
  const button = document.createElement("button");
  button.textContent = "⭐".repeat(level);
  name(button, () => t("Show the blocks up to level {}", level));
  button.onclick = () => {
    shownLevel = level;
    writeLevel(level);
    showPalette();
  };
  $("levels").append(button);
}
showPalette();

$("undo").onclick = () => {
  player.stop();
  closeChoices();
  state = undoSteps.pop() ?? state;
  writeProgram(slot, state);
  render();
};

// ---------- The six programs ----------

function openFolder() {
  cancelDrag();
  player.stop();
  closeChoices();
  programs[slot] = state;
  const buttons = programs.map((program, index) => {
    const button = document.createElement("button");
    const empty = program.rows.length === 0;
    name(button, () => t(empty ? "Program {}, empty" : "Program {}", index + 1));
    button.setAttribute("aria-current", index === slot);
    button.append(empty ? "➕" : drawSmall(program));
    button.onclick = () => {
      $("programs").close();
      openSlot(index);
    };
    return button;
  });
  $("slots").replaceChildren(...buttons);
  $("share").disabled = state.rows.length === 0;
  if (!$("programs").open) $("programs").showModal();
  buttons[slot].focus();
}
$("folder").onclick = openFolder;
// A tap beside the slots closes them.
$("programs").addEventListener("click", (event) => event.target === $("programs") && $("programs").close());

function openSlot(next) {
  if (next === slot) return;
  undoOfSlot[slot] = undoSteps;
  slot = next;
  state = programs[slot];
  undoSteps = undoOfSlot[slot];
  writeSlot(slot);
  mat.reset();
  openTab(tabFor(state));
  area.scrollTo(0, 0);
  render();
}

// Another tab has changed a program: take it over, so that this tab does not write an old one.
onOtherTab((index, program) => {
  programs[index] = program;
  undoOfSlot[index] = [];
  if (index !== slot) return;
  cancelDrag();
  player.stop();
  closeChoices();
  state = program;
  undoSteps = undoOfSlot[index];
  render();
});

// ---------- Sharing a program as a link ----------

$("share").onclick = async () => {
  const link = toLink(state, pageFor(location));
  try {
    await navigator.clipboard.writeText(link);
  } catch {
    prompt(t("Copy this link:"), link);
    return;
  }
  $("share").textContent = "✅";
  setTimeout(() => ($("share").textContent = "🔗"), 2000);
};

// The text is for adults and screen readers.
function showNote(picture, text) {
  // An open folder covers everything that is not inside it.
  ($("programs").open ? $("programs") : document.body).append($("note"));
  $("note").textContent = picture;
  name($("note"), text);
  $("note").hidden = false;
  setTimeout(() => ($("note").hidden = true), 6000);
}

// Puts the program from a link into an empty slot. It never replaces another program.
function receive() {
  if (!hasProgram(location.hash)) return;
  const shared = fromHash(location.hash);
  if (!shared) return showNote("🔗❌", "This link is damaged.");
  cancelDrag();
  player.stop();
  closeChoices();
  programs[slot] = state;
  const text = model.save(shared);
  let index = programs.findIndex((program) => model.save(program) === text);
  if (index < 0) {
    index = programs.findIndex((program) => program.rows.length === 0);
    if (index < 0) {
      // The link stays in the address, so that a reload tries again.
      openFolder();
      return showNote("🔗📁❗", "All programs are full. Empty one, then reload this page.");
    }
    programs[index] = shared;
    undoOfSlot[index] = [];
    writeProgram(index, shared);
    if (index === slot) {
      state = shared;
      undoSteps = undoOfSlot[index];
      render();
    }
  }
  history.replaceState(null, "", location.pathname + location.search);
  $("programs").close();
  openSlot(index);
}
window.addEventListener("hashchange", receive);

// ---------- Dragging ----------

const START_DISTANCE = 6;

// Position on the block area, also when it is scrolled.
function toArea(x, y) {
  const box = area.getBoundingClientRect();
  return { x: x - box.left + area.scrollLeft, y: y - box.top + area.scrollTop };
}
const inside = (element, x, y) => {
  const box = element.getBoundingClientRect();
  return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
};

const draggable = (event) => event.target.closest("#blocks [data-type], #rows .block");

// Without this, a finger on a block scrolls the area instead of moving the block.
document.addEventListener("touchstart", (event) => draggable(event) && event.preventDefault(), {
  passive: false,
});

document.addEventListener("pointerdown", (event) => {
  if (drag || event.button !== 0) return;
  const source = draggable(event);
  if (!source) return;
  const box = source.querySelector(".shape").getBoundingClientRect();
  drag = {
    pointer: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    grabX: event.clientX - box.left,
    grabY: event.clientY - box.top,
    type: source.dataset.type,
    blockId: source.dataset.id && Number(source.dataset.id),
    row: null, // filled when the movement begins
  };
});

function beginDrag() {
  player.stop();
  if (drag.blockId) {
    const lifted = model.lift(state, drag.blockId);
    drag.rest = lifted.state;
    drag.row = lifted.row;
  } else {
    drag.rest = state;
    drag.row = model.newRow(drag.type);
  }
  for (const { block, x, y } of model.layout(drag.row)) {
    const element = drawBlock(block);
    element.style.transform = `translate(${x}px, ${y}px)`;
    $("dragged").append(element);
  }
  document.body.classList.add("dragging");
}

function endDrag() {
  drag = null;
  $("dragged").replaceChildren();
  $("dragged").style.transform = "";
  $("bin").classList.remove("open");
  document.body.classList.remove("dragging");
}

// Where the dragged blocks would go now: "bin", "area" or "outside".
const target = (event) =>
  inside($("bin"), event.clientX, event.clientY) ? "bin"
    : inside(area, event.clientX, event.clientY) ? "area" : "outside";

function moveDrag(event) {
  const left = event.clientX - drag.grabX;
  const top = event.clientY - drag.grabY;
  $("dragged").style.transform = `translate(${left}px, ${top}px)`;
  Object.assign(drag.row, toArea(left, top));
  const place = target(event);
  $("bin").classList.toggle("open", place === "bin");
  const snaps = place === "area" && model.findSlot(drag.rest, drag.row, nesting());
  if (snaps) render(model.drop(drag.rest, drag.row, nesting()), new Set(model.allBlocks(drag.row).map((b) => b.id)));
  else render(drag.rest);
}

document.addEventListener("pointermove", (event) => {
  if (event.pointerId !== drag?.pointer) return;
  if (!drag.row) {
    const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (distance < START_DISTANCE) return;
    beginDrag();
  }
  moveDrag(event);
});

document.addEventListener("pointerup", (event) => {
  if (event.pointerId !== drag?.pointer) return;
  if (!drag.row) {
    const { type, blockId } = drag;
    endDrag();
    if (!blockId) {
      addByClick(type);
      afterAdding(type);
    }
    else if (blockId !== justClosed) openChoices(blockId);
    return;
  }
  moveDrag(event);
  const { rest, row, type, blockId } = drag;
  const place = target(event);
  endDrag();
  if (place === "area") {
    change(model.drop(rest, row, nesting()));
    if (!blockId) afterAdding(type);
  }
  else if (place === "bin") change(rest);
  else render(); // dropped elsewhere: everything stays as it was
});

function cancelDrag() {
  if (!drag) return;
  endDrag();
  render();
}
document.addEventListener("pointercancel", (event) => event.pointerId === drag?.pointer && cancelDrag());
window.addEventListener("blur", cancelDrag);
document.addEventListener("keydown", (event) => event.key === "Escape" && cancelDrag());

render();
receive();
