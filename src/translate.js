// Translates the JR program format into code that uses the MakeJunior extensions.

const choice = (type) => (value) => `${type}.${value}`;
const carSensors = ["Wall", "Line", "LineLeft", "LineRight"];
const sensor = (value) =>
  carSensors.includes(value) ? `jrCar.sensor(JrCarSensor.${value})` : `jr.sensor(JrSensor.${value})`;
const number = (value) => {
  if (!Number.isInteger(value)) throw new Error(`Not a whole number: ${value}`);
  return String(value);
};

const blocks = {
  onStart: ["jr.onStart"],
  onButton: ["jr.onButton", choice("JrButton")],
  whileHeld: ["jr.whileHeld", choice("JrButton")],
  onShake: ["jr.onShake"],
  onTilt: ["jr.onTilt", choice("JrTilt")],
  showPicture: ["jr.showPicture", choice("JrPicture")],
  playSound: ["jr.playSound", choice("JrSound")],
  clear: ["jr.clear"],
  wait: ["jr.wait", number],
  repeat: ["jr.repeat", number],
  repeatForever: ["jr.repeatForever"],
  waitUntil: ["jr.waitUntil", sensor],
  repeatUntil: ["jr.repeatUntil", sensor],
  fork: ["jr.fork", sensor],
  forkOther: ["jr.forkOther"],
  forward: ["jrCar.forward", number],
  back: ["jrCar.back", number],
  turnLeft: ["jrCar.turnLeft", number],
  turnRight: ["jrCar.turnRight", number],
  setSpeed: ["jrCar.setSpeed", choice("JrCarSpeed")],
  onMessage: ["jrCar.onMessage", choice("JrCarColor")],
  sendMessage: ["jrCar.sendMessage", choice("JrCarColor")],
  motor: ["jrCar.motor", choice("JrCarSwitch")],
  lights: ["jrCar.lights", choice("JrCarSwitch")],
};

function call([block, parameter], body, indent) {
  if (!Object.hasOwn(blocks, block)) throw new Error(`Unknown block: ${block}`);
  const [name, format] = blocks[block];
  const args = format ? [format(parameter)] : [];
  if (body) args.push(`function () {\n${steps(body, indent + "    ")}${indent}}`);
  return `${indent}${name}(${args.join(", ")})\n`;
}

// A fork is two blocks of the extension, one for each lane.
const step = (s, indent) =>
  s[0] === "fork"
    ? call(s, s[2], indent) + call(["forkOther"], s[3], indent)
    : call(s, s[2], indent);
const steps = (list, indent) => list.map((s) => step(s, indent)).join("");

export function toProject(program) {
  const dependencies = program.car
    ? { core: "*", "makejunior-car": "github:CalDole/pxt-makejunior-car#v0.1.0" }
    : { core: "*", makejunior: "github:CalDole/pxt-makejunior#v0.1.0" };
  // Without a model the micro:bit shows arrows instead of driving.
  const setup = program.drives && program.model ? `jrCar.start(robot.${program.model})\n` : "";
  const code = setup + program.scripts.map((s) => call(s.start, s.steps, "")).join("");
  return {
    "main.ts": code,
    "main.blocks": "",
    "README.md": " ",
    "pxt.json": JSON.stringify({
      name: "makejunior-program",
      dependencies,
      files: ["main.blocks", "main.ts", "README.md"],
      preferredEditor: "tsprj",
      // Programs that drive are too big for a micro:bit V1. The file then holds only a stand-in for it.
      // A remote control, which only sends messages, works on both.
      ...(program.drives && { disablesVariants: ["mbdal"] }),
    }),
  };
}
