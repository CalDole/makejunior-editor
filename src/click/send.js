// Turns the blocks into a program file and sends it to a real micro:bit.
// Uses engine B: it only makes the file. Engine A would also run the program, with sound.
import { toProject } from "../translate.js";
import { connect, send } from "../usb.js";

const BUILD_LIMIT = 90_000;
let engine;
let lastBuild = Promise.resolve();

async function build(files) {
  engine ??= import("../engines/built-in-compiler.js").then((m) =>
    m.createEngine(null, (text) => console.debug(text))
  );
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Making the program took too long")), BUILD_LIMIT);
  });
  try {
    return await Promise.race([engine.then((e) => e.build(files)), limit]);
  } catch (error) {
    engine = undefined; // the next try begins afresh, e.g. when the internet is back
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

// Checked before sending, because sending pauses the micro:bit first.
async function connectFor(program) {
  const version = await connect();
  if (program.drives && version === "V1") {
    throw Object.assign(new Error("Programs that drive need a micro:bit V2"), { code: "needs-v2" });
  }
}

// onProgress gets a number from 0 to 1 while the program is being transferred.
// Resolves to false when no micro:bit was chosen.
export async function sendProgram(program, onProgress) {
  const files = toProject(program);
  // One build at a time. An earlier one can still run when its device choice was cancelled.
  lastBuild = lastBuild.catch(() => {}).then(() => build(files));
  try {
    // Building goes on while the browser shows its device list.
    const [, hex] = await Promise.all([connectFor(program), lastBuild]);
    await send(hex, (stage, part) => part !== undefined && onProgress(part));
    return true;
  } catch (error) {
    if (error.code === "no-device-selected") return false;
    throw error;
  }
}
