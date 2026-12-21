// The blocks: meaning, look and shape.
// Emoji are PLACEHOLDERS until the real icons are designed.
import { t } from "./texts.js";

export const WIDTH = 88;
export const HEIGHT = 80;

// A repeat or a fork stands around other blocks: an arm on the left with the choice,
// a narrow arm on the right, and between them one or two lanes with a bar below each.
export const ARM = WIDTH;
export const BAR = 22;
const RIGHT_ARM = 40;

const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);
export const widthOfAll = (blocks) => sum(blocks.map(widthOf));
export const heightOfAll = (blocks) => Math.max(HEIGHT, ...blocks.map(heightOf));
// An empty lane has room for one block.
const roomIn = (block) => Math.max(WIDTH, ...block.lanes.map(widthOfAll));
export const widthOf = (block) => (block.lanes ? ARM + roomIn(block) + RIGHT_ARM : WIDTH);
export const heightOf = (block) => (block.lanes ? topOf(block, block.lanes.length) : HEIGHT);
// How far a lane is below the top of its block.
export const topOf = (block, lane) => sum(block.lanes.slice(0, lane).map((l) => heightOfAll(l) + BAR));

// Choices with `logo` show the touch logo of the micro:bit V2. A V1 does not have it.
const buttons = [
  { value: "A", text: "A", label: "A" },
  { value: "B", text: "B", label: "B" },
  { value: "Logo", logo: true, label: "Logo" },
];

const sensors = [
  { value: "Dark", text: "🌙", label: "Dark" },
  { value: "Bright", text: "☀️", label: "Bright" },
  { value: "Shaken", text: "📳", label: "Shaken" },
  { value: "ButtonA", text: "✊A", label: "Button {} held", part: "A" },
  { value: "ButtonB", text: "✊B", label: "Button {} held", part: "B" },
  { value: "ButtonLogo", text: "✊", logo: true, label: "Logo held" },
  { value: "Wall", text: "🧱", label: "Wall ahead", car: true },
  { value: "Line", text: "⬛", label: "Line", car: true },
  { value: "LineLeft", text: "⬅️⬛", label: "Line on the left", car: true },
  { value: "LineRight", text: "⬛➡️", label: "Line on the right", car: true },
];

// `name` and the chosen value are the block in the MakeJunior program format.
// `choices` are what a child can pick on the block. `value`, or else the first one, is the default.
// `level` is the level from which the palette shows a block, 1 if it is missing.
// `fills` blocks fill up from left to right while they run.
// `senses` blocks go on when a sensor says yes. Their value is the sensor.
// `car` blocks and choices belong to a robot car. Those with `radio` also work without one. `drive` blocks show an arrow on the screen, and one
// step takes `time` milliseconds at medium speed, as in the extension.
// `cap` begins a script, `end` closes it, and `lanes` is the number of lanes for other blocks.
// `label` is for tooltips and screen readers, see texts.js. It is never on a block.
const steps = (from1to) => Array.from({ length: from1to }, (_, i) => ({ value: i + 1, text: String(i + 1), label: String(i + 1) }));
const carLengths = { car: true, time: 500, color: "#64879d", choices: steps(5) };
const quarterTurns = { car: true, time: 350, color: "#64879d", choices: steps(4) };

const colors = [
  { value: "Red", text: "🔴", label: "Red" },
  { value: "Yellow", text: "🟡", label: "Yellow" },
  { value: "Green", text: "🟢", label: "Green" },
  { value: "Blue", text: "🔵", label: "Blue" },
];

export const blockTypes = {
  start: { name: "onStart", cap: true, color: "#f2b705", icon: "🏁", label: "Start" },
  button: {
    name: "onButton", cap: true, color: "#f2b705", icon: "👆", label: "When pressed",
    choices: buttons,
  },
  // Repeats the script while the button is held down.
  hold: {
    name: "whileHeld", level: 2, cap: true, color: "#f2b705", icon: "✊", label: "While held down",
    choices: buttons,
  },
  shake: { name: "onShake", level: 2, cap: true, color: "#f2b705", icon: "📳", label: "When shaken" },
  tilt: {
    name: "onTilt", level: 2, cap: true, color: "#f2b705", icon: "⚖️", label: "When tilted",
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
    name: "repeat", value: 4, lanes: 1, color: "#e57399", icon: "🔁", label: "Repeat",
    choices: [2, 3, 4, 5, 10].map((value) => ({ value, text: String(value), label: String(value) })),
  },
  repeatUntil: {
    name: "repeatUntil", value: "Shaken", level: 2, senses: true, lanes: 1, color: "#e57399", icon: "🔁",
    label: "Repeat until", choices: sensors,
  },
  // Runs the upper lane when the sensor says yes, otherwise the lower one.
  // It begins with dark: shaking is hardly ever just happening when the fork looks.
  fork: {
    name: "fork", level: 3, senses: true, lanes: 2, color: "#3fa9a4", icon: "🔀",
    label: "Fork: above if yes, below if no", choices: sensors,
  },
  // Repeats everything that stands before it.
  forever: { name: "repeatForever", end: true, color: "#e57399", icon: "♾️", label: "Repeat forever" },
  forward: { name: "forward", drive: "North", icon: "⬆️", label: "Drive forward", ...carLengths },
  back: { name: "back", drive: "South", icon: "⬇️", label: "Drive back", ...carLengths },
  turnLeft: { name: "turnLeft", drive: "West", icon: "⬅️", label: "Turn left", ...quarterTurns },
  turnRight: { name: "turnRight", drive: "East", icon: "➡️", label: "Turn right", ...quarterTurns },
  speed: {
    // Begins with fast, because medium is the speed without this block.
    name: "setSpeed", value: "Fast", car: true, color: "#64879d", icon: "💨", label: "Speed",
    choices: [
      { value: "Slow", text: "🐢", label: "Slow" },
      { value: "Medium", text: "🚶", label: "Medium" },
      { value: "Fast", text: "🐇", label: "Fast" },
    ],
  },
  // A message from another micro:bit.
  message: {
    name: "onMessage", level: 2, cap: true, car: true, radio: true, color: "#f2b705", icon: "📬",
    label: "When a message arrives",
    choices: colors,
  },
  // Drives until it is switched off.
  motor: {
    name: "motor", level: 2, car: true, color: "#64879d", icon: "⚙️", label: "Motor",
    choices: [
      { value: "On", text: "▶️", label: "On" },
      { value: "Off", text: "⏹️", label: "Off" },
    ],
  },
  lights: {
    name: "lights", car: true, color: "#64879d", icon: "💡", label: "Headlights",
    choices: [
      { value: "On", text: "▶️", label: "On" },
      { value: "Off", text: "⏹️", label: "Off" },
    ],
  },
  sendMessage: {
    name: "sendMessage", level: 2, car: true, radio: true, color: "#64879d", icon: "✉️", label: "Send message",
    choices: colors,
  },
};

// A block is { type, value, lanes }. The value is missing when there is nothing to choose,
// and only repeats and forks have lanes, a list of blocks each.
export const newBlock = (type) => {
  const { choices, value, lanes } = blockTypes[type];
  return {
    type, value: value ?? choices?.[0].value,
    ...(lanes && { lanes: Array.from({ length: lanes }, () => []) }),
  };
};

const headOf = ({ type, value }) => [blockTypes[type].name, ...(value === undefined ? [] : [value])];
export const stepOf = (block) => [...headOf(block), ...(block.lanes ?? []).map((lane) => lane.map(stepOf))];

// Names what a start cap waits for, for example "onButton:A" or "onShake".
export const eventOf = (cap) => stepOf(cap).join(":");

// Returns undefined for a step that no block can show.
export function blockOfStep(step) {
  const head = JSON.stringify(step.slice(0, 2));
  const lanes = step.slice(2).map((lane) => lane.map(blockOfStep));
  for (const type of Object.keys(blockTypes)) {
    const { choices } = blockTypes[type];
    const block = newBlock(type);
    if ((block.lanes?.length ?? 0) !== lanes.length) continue;
    const blocks = choices ? choices.map(({ value }) => ({ ...block, value })) : [block];
    const match = blocks.find((b) => JSON.stringify(headOf(b)) === head);
    if (match) return { ...match, ...(lanes.length && { lanes }) };
  }
}

const choiceOf = ({ type, value }) => blockTypes[type].choices?.find((c) => c.value === value);
export const isOfCar = (block) => !!(blockTypes[block.type].car || choiceOf(block)?.car);
export const needsCar = (block) => isOfCar(block) && !blockTypes[block.type].radio;
export const usesLogo = (block) => !!choiceOf(block)?.logo;

export const labelOf = (block) => {
  const { label } = blockTypes[block.type];
  const choice = choiceOf(block);
  return choice ? t("{}: {}", t(label), t(choice.label, choice.part)) : t(label);
};

// The logo of the micro:bit, around the point 0 0.
export const drawLogo = () =>
  svg("g", { class: "logo" },
    svg("rect", { x: -17, y: -10, width: 34, height: 20, rx: 10 }),
    svg("circle", { cx: -7, cy: 0, r: 3 }),
    svg("circle", { cx: 7, cy: 0, r: 3 })
  );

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

// The first lane is open at the top, the others are holes.
function laneShape(room, heights) {
  const tab = "v26 h5 q7 0 7 7 v14 q0 7 -7 7 h-5";
  const notch = "h5 q7 0 7 -7 v-14 q0 -7 -7 -7 h-5";
  const inner = ARM + room;
  let top = 0;
  const edges = heights.map((height) => {
    const full = height >= HEIGHT; // too low for tab and notch in the palette
    const edge = `${full ? tab : ""} V${top + height} H${inner} ${full ? `V${top + 54} ${notch}` : ""} V${top}`;
    const start = `M${ARM} ${top}`;
    top += height + BAR;
    return { edge, start };
  });
  const holes = edges.slice(1).map(({ start, edge }) => `${start} ${edge} Z`).join(" ");
  return `M0 0 H${ARM} ${edges[0].edge} H${inner + RIGHT_ARM} ${tab} V${top} H0 V54 ${notch} Z ${holes}`;
}

// A text, the logo, or a text with the logo behind it.
function drawChoice({ text, logo }, x, y, size) {
  const parts = [];
  if (text) parts.push(svg("text", { class: size, x: logo ? x - 23 : x, y }, text));
  if (logo) {
    const drawing = drawLogo();
    drawing.setAttribute("transform", text ? `translate(${x + 16} ${y}) scale(0.9)` : `translate(${x} ${y})`);
    parts.push(drawing);
  }
  return parts;
}

// A white field like in a form: what is in it can be changed by tapping the block.
// It holds the choice and an arrow, and has a fixed size, so that nothing jumps.
function drawField(look, cap) {
  const { icon, text, logo } = look;
  const left = cap ? 20 : 16;
  const right = 86;
  // The choice of a picture or sound block is its big icon, all others have it below the icon.
  const own = look.choices.some((choice) => choice.icon);
  const [top, height] = !own ? [43, 32] : text ? [5, 46] : [14, 52];
  const x = (left + right - 18) / 2;
  const y = top + height / 2;
  const choice = [];
  if (own) {
    choice.push(svg("text", { class: "icon", x, y }, icon));
  } else if (logo && text) {
    const drawing = drawLogo();
    drawing.setAttribute("transform", `translate(${x + 13} ${y}) scale(0.66)`);
    choice.push(svg("text", { class: "value", x: x - 12.5, y }, text), drawing);
  } else {
    choice.push(...drawChoice(look, x, y, "value"));
  }
  const wide = (logo && text) || (!own && [...text ?? ""].length > 2);
  return svg("g", { class: `field${own ? " own" : wide ? " wide" : ""}` },
    svg("rect", { x: left, y: top, width: right - left, height, rx: 11 }),
    ...choice,
    svg("path", { class: "more", d: `M${right - 19} ${y - 4} h15 l-7.5 9 Z` })
  );
}

// The other lane of a fork shows the sensor crossed out.
const crossedOut = (choice, x, y, size) => [
  ...drawChoice(choice, x, y, size),
  svg("path", { class: "cross", d: `M${x - 24} ${y + 15} L${x + 24} ${y - 15}` }),
];

// What changes the look of a block besides its choice.
export const sizeOf = (block) => (block.lanes ? [roomIn(block), ...block.lanes.map(heightOfAll)].join(" ") : "");

// The height of every block with lanes in the palette.
export const PALETTE_HEIGHT = HEIGHT + BAR;
const PALETTE_ROOM = 16;

// In the `palette` a block with lanes is smaller, to save space. There is no field,
// because nothing can be chosen there.
export function drawBlock(block, palette = false) {
  const { type, lanes } = block;
  const { cap, end, fills, color, choices } = blockTypes[type];
  const look = { ...blockTypes[type], ...choiceOf(block) };
  const { icon, text, logo } = look;
  const small = text || logo;
  const shape = cap ? CAP : end ? END : !lanes ? COMMAND : palette
    ? laneShape(PALETTE_ROOM, lanes.map(() => PALETTE_HEIGHT / lanes.length - BAR))
    : laneShape(roomIn(block), lanes.map(heightOfAll));
  const middle = cap || end ? 48 : 50;
  const g = svg("g", { class: "block" });
  g.append(svg("path", { class: "shape", d: shape, fill: color, "fill-rule": "evenodd" }));
  if (fills) g.append(svg("path", { class: "filling", d: shape }));
  if (choices && !palette) {
    // The icon says what the block does, the field which one. A sound also has its speaker.
    if (!choices.some((choice) => choice.icon)) g.append(svg("text", { class: "icon", x: middle, y: 23 }, icon));
    else if (text) g.append(svg("text", { class: "value", x: middle, y: 64 }, text));
    g.append(drawField(look, cap));
  } else {
    g.append(svg("text", { class: "icon", x: middle, y: small ? (choices ? 27 : 32) : choices ? 37 : 41 }, icon));
    g.append(...drawChoice(look, middle, choices ? 56 : 64, "value"));
  }
  if (lanes?.length === 2) {
    const place = palette ? [85, "value"] : [topOf(block, 1) + HEIGHT / 2, logo || [...text].length > 2 ? "value" : "icon"];
    g.append(...crossedOut(look, middle, ...place));
  }
  return g;
}
