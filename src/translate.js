// Translates the JR program format into code that uses the MakeJunior extensions.

const choice = (type) => (value) => `${type}.${value}`;
const sensor = (value) => `jr.sensor(JrSensor.${value})`;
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
  forward: ["jrCar.forward", number],
  back: ["jrCar.back", number],
  turnRight: ["jrCar.turnRight", number],
};

function call([block, parameter], body, indent) {
  if (!Object.hasOwn(blocks, block)) throw new Error(`Unknown block: ${block}`);
  const [name, format] = blocks[block];
  const args = format ? [format(parameter)] : [];
  if (body) args.push(`function () {\n${steps(body, indent + "    ")}${indent}}`);
  return `${indent}${name}(${args.join(", ")})\n`;
}

const steps = (list, indent) => list.map((s) => call(s, s[2], indent)).join("");

export function toProject(program) {
  const dependencies = program.car
    ? { core: "*", "makejunior-car": "github:CalDole/pxt-makejunior-car#v0.1.0" }
    : { core: "*", makejunior: "github:CalDole/pxt-makejunior#v0.1.0" };
  const setup = program.car ? "jrCar.start(robot.elecfreaksCuteBot)\n" : "";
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
    }),
  };
}
