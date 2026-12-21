// The six programs of a child: saving them on this device and drawing them small.
import { drawBlock, svg } from "./blocks.js";
import { cars } from "./cars.js";
import * as model from "./model.js";
import { languages } from "./texts.js";

const SLOTS = 6;
const KEY = "makejunior-click-model";
// The first slot uses the key from the time when there was only one program.
const keyOf = (slot) => (slot === 0 ? KEY : `${KEY}-${slot + 1}`);

// Storage can be switched off in a browser. The editor then works without it,
// and the programs last until the page is closed.
function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, text) {
  try { localStorage.setItem(key, text); } catch { /* not saved */ }
}

export const readPrograms = () => Array.from({ length: SLOTS }, (_, slot) => model.load(read(keyOf(slot))));
export const writeProgram = (slot, state) => write(keyOf(slot), model.save(state));

// Calls back when another tab of this browser has changed a program.
export function onOtherTab(changed) {
  window.addEventListener("storage", ({ key, newValue }) => {
    const slot = Array.from({ length: SLOTS }, (_, i) => keyOf(i)).indexOf(key);
    if (slot >= 0) changed(slot, model.load(newValue));
  });
}

export function readSlot() {
  const slot = Number(read(`${KEY}-slot`));
  return Number.isInteger(slot) && slot >= 0 && slot < SLOTS ? slot : 0;
}
export const writeSlot = (slot) => write(`${KEY}-slot`, String(slot));

export const LEVELS = 3;
export function readLevel() {
  const level = Number(read(`${KEY}-level`));
  return Number.isInteger(level) && level >= 1 && level <= LEVELS ? level : 1;
}
export const writeLevel = (level) => write(`${KEY}-level`, String(level));

// The language of the tooltips. Empty when an adult has not chosen one: then the browser decides.
export function readLanguage() {
  const code = read(`${KEY}-language`);
  return languages.some(([known]) => known === code) ? code : "";
}
export const writeLanguage = (code) => write(`${KEY}-language`, code);

// Whether the car blocks are offered, and the car model. They belong to this device, not to a program.
export function readCar() {
  const name = read(`${KEY}-car-model`);
  return { on: read(`${KEY}-car`) === "on", model: cars.some(([id]) => id === name) ? name : "" };
}
export function writeCar({ on, model: name }) {
  write(`${KEY}-car`, on ? "on" : "off");
  write(`${KEY}-car-model`, name);
}

const EDGE = 16;

// A small picture of all blocks. It never makes few blocks larger than about half size.
export function drawSmall(state) {
  const right = Math.max(560, ...state.rows.map((row) => row.x + model.rowWidth(row) + EDGE));
  const bottom = Math.max(340, ...state.rows.map((row) => row.y + model.rowHeight(row) + EDGE));
  const picture = svg("svg", {
    viewBox: `0 0 ${right} ${bottom}`, preserveAspectRatio: "xMinYMin meet", "aria-hidden": true,
  });
  for (const row of state.rows) {
    const loose = !model.isScript(row);
    for (const { block, x, y } of model.layout(row)) {
      const element = drawBlock(block);
      element.classList.toggle("loose", loose);
      element.setAttribute("transform", `translate(${row.x + x} ${row.y + y})`);
      picture.append(element);
    }
  }
  return picture;
}
