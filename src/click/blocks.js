// The blocks: meaning, look and shape.
// Emoji are PLACEHOLDERS until the real icons are designed.

export const WIDTH = 88;
export const HEIGHT = 80;

// A repeat stands around other blocks: an arm on the left with the number,
// a bar below them and a narrow arm on the right.
export const ARM = WIDTH;
export const BAR = 22;
const RIGHT_ARM = 40;

export const widthOfAll = (blocks) => blocks.reduce((sum, block) => sum + widthOf(block), 0);
// An empty repeat has room for one block.
export const roomIn = (block) => Math.max(WIDTH, widthOfAll(block.inside ?? []));
export const widthOf = (block) => (block.inside ? ARM + roomIn(block) + RIGHT_ARM : WIDTH);

const sensors = [
  { value: "Dark", text: "🌙", label: "Dark" },
  { value: "Bright", text: "☀️", label: "Bright" },
  { value: "Shaken", text: "📳", label: "Shaken" },
  { value: "ButtonA", text: "✊A", label: "Button A held" },
  { value: "ButtonB", text: "✊B", label: "Button B held" },
];

// `name` and the chosen value are the block in the MakeJunior program format.
// `choices` are what a child can pick on the block. `value`, or else the first one, is the default.
// `level` is the level from which the palette shows a block, 1 if it is missing.
// `fills` blocks fill up from left to right while they run.
// `senses` blocks go on when a sensor says yes. Their value is the sensor.
// `cap` begins a script, `end` closes it, and `wraps` stands around other blocks.
// `label` is only for screen readers, never visible.
export const blockTypes = {
  start: { name: "onStart", cap: true, color: "#f2b705", icon: "🏁", label: "Start" },
  button: {
    name: "onButton", cap: true, color: "#f2b705", icon: "👆", label: "Button",
    choices: ["A", "B"].map((value) => ({ value, text: value, label: value })),
  },
  // Repeats the script while the button is held down.
  hold: {
    name: "whileHeld", level: 2, cap: true, color: "#f2b705", icon: "✊", label: "While held",
    choices: ["A", "B"].map((value) => ({ value, text: value, label: value })),
  },
  shake: { name: "onShake", level: 2, cap: true, color: "#f2b705", icon: "📳", label: "Shake" },
  tilt: {
    name: "onTilt", level: 2, cap: true, color: "#f2b705", icon: "⚖️", label: "Tilt",
    choices: [
      { value: "Left", text: "⬅️", label: "Left" },
      { value: "Right", text: "➡️", label: "Right" },
    ],
  },
  picture: {
    name: "showPicture", color: "#9b6bd3", label: "Show picture",
    choices: [
      { value: "Heart", icon: "❤️", label: "Heart" },
      { value: "Happy", icon: "🙂", label: "Happy" },
      { value: "Sad", icon: "🙁", label: "Sad" },
      { value: "Star", icon: "⭐", label: "Star" },
    ],
  },
  clear: { name: "clear", color: "#9b6bd3", icon: "🧽", label: "Clear screen" },
  sound: {
    // The speaker tells a sad sound from a sad picture.
    name: "playSound", color: "#4caf6d", text: "🔊", label: "Play sound",
    choices: [
      { value: "Bell", icon: "🔔", label: "Bell" },
      { value: "Party", icon: "🎉", label: "Party" },
      { value: "Jump", icon: "🐸", label: "Jump" },
      { value: "Sad", icon: "😢", label: "Sad" },
    ],
  },
  wait: {
    // Shown in seconds, saved in tenths of a second like in the extension.
    name: "wait", value: 10, fills: true, color: "#f0883e", icon: "⏱️", label: "Wait, in seconds",
    choices: [5, 10, 20, 30, 50].map((value) => ({
      value, text: value === 5 ? "½" : String(value / 10), label: String(value / 10),
    })),
  },
  waitUntil: {
    name: "waitUntil", value: "Shaken", level: 2, senses: true, color: "#f0883e", icon: "⏳", label: "Wait until",
    choices: sensors,
  },
  repeat: {
    name: "repeat", value: 4, wraps: true, color: "#e57399", icon: "🔁", label: "Repeat",
    choices: [2, 3, 4, 5, 10].map((value) => ({ value, text: String(value), label: String(value) })),
  },
  repeatUntil: {
    name: "repeatUntil", value: "Shaken", level: 2, senses: true, wraps: true, color: "#e57399", icon: "🔁",
    label: "Repeat until", choices: sensors,
  },
  // Repeats everything that stands before it.
  forever: { name: "repeatForever", end: true, color: "#e57399", icon: "♾️", label: "Repeat forever" },
};

// A block is { type, value, inside }. The value is missing when there is nothing to choose,
// and only a repeat has a list of blocks inside.
export const newBlock = (type) => {
  const { choices, value, wraps } = blockTypes[type];
  return { type, value: value ?? choices?.[0].value, ...(wraps && { inside: [] }) };
};

export function stepOf({ type, value, inside }) {
  const step = [blockTypes[type].name];
  if (value !== undefined) step.push(value);
  if (inside) step.push(inside.map(stepOf));
  return step;
}

// Names what a start cap waits for, for example "onButton:A" or "onShake".
export const eventOf = (cap) => stepOf(cap).join(":");

// Returns undefined for a step that no block can show.
export function blockOfStep(step) {
  const inside = Array.isArray(step[2]) && { inside: step[2].map(blockOfStep) };
  for (const type of Object.keys(blockTypes)) {
    const { choices } = blockTypes[type];
    const blocks = choices ? choices.map(({ value }) => ({ ...newBlock(type), value })) : [newBlock(type)];
    const empty = JSON.stringify(inside ? [step[0], step[1], []] : step);
    const match = blocks.find((block) => JSON.stringify(stepOf(block)) === empty);
    if (match) return { ...match, ...inside };
  }
}

export const labelOf = ({ type, value }) => {
  const { choices, label } = blockTypes[type];
  return choices ? `${label}: ${choices.find((c) => c.value === value).label}` : label;
};

const TAB = "v26 h5 q7 0 7 7 v14 q0 7 -7 7 h-5 V80";
const NOTCH = "V54 h5 q7 0 7 -7 v-14 q0 -7 -7 -7 h-5 Z";
const COMMAND = `M0 0 H${WIDTH} ${TAB} H0 ${NOTCH}`;
const CAP = `M38 0 H${WIDTH} ${TAB} H38 A38 40 0 0 1 38 0 Z`;

const SVG = "http://www.w3.org/2000/svg";
export function svg(name, attributes = {}, ...children) {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value);
  element.append(...children);
  return element;
}

// A command with a round right edge, so nothing fits behind it.
const END = `M0 0 H50 A38 40 0 0 1 50 80 H0 V54 h5 q7 0 7 -7 v-14 q0 -7 -7 -7 h-5 Z`;

function repeatShape(room) {
  const tab = "v26 h5 q7 0 7 7 v14 q0 7 -7 7 h-5";
  const notch = "V54 h5 q7 0 7 -7 v-14 q0 -7 -7 -7 h-5 V0";
  const inner = ARM + room;
  return `M0 0 H${ARM} ${tab} V${HEIGHT} H${inner} ${notch} H${inner + RIGHT_ARM} ${tab} V${HEIGHT + BAR} H0 ${notch} Z`;
}

// `room` is the space inside a repeat.
export function drawBlock(block, room = roomIn(block)) {
  const { type, value } = block;
  const { cap, end, wraps, fills, color, choices } = blockTypes[type];
  const { icon, text } = { ...blockTypes[type], ...choices?.find((c) => c.value === value) };
  const shape = cap ? CAP : end ? END : wraps ? repeatShape(room) : COMMAND;
  const middle = cap || end ? 48 : 50;
  const g = svg("g", { class: "block" });
  g.append(svg("path", { class: "shape", d: shape, fill: color }));
  if (fills) g.append(svg("path", { class: "filling", d: shape }));
  g.append(
    svg("text", { class: "icon", x: middle, y: text ? (choices ? 27 : 32) : choices ? 37 : 41 }, icon)
  );
  if (text) g.append(svg("text", { class: "value", x: middle, y: choices ? 56 : 64 }, text));
  // A small arrow shows that the block can be tapped to choose something else.
  if (choices) g.append(svg("path", { class: "more", d: `M${middle - 7} 69 h14 l-7 7 Z` }));
  return g;
}
