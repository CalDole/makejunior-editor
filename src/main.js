import { programs } from "./programs.js";
import { toProject } from "./translate.js";
import { connect, send } from "./usb.js";

const $ = (id) => document.getElementById(id);
const log = (text) => {
  $("log").textContent += `${(performance.now() / 1000).toFixed(1)} s  ${text}\n`;
  $("log").scrollTop = $("log").scrollHeight;
};

for (const [id, program] of Object.entries(programs)) $("program").add(new Option(program.name, id));
const files = () => toProject(programs[$("program").value]);
const showCode = () => ($("code").textContent = files()["main.ts"]);
$("program").onchange = showCode;
showCode();

// Engines are loaded on first use, so that neither slows down the other.
const loaders = {
  a: () => import("./engines/hidden-makecode.js"),
  b: () => import("./engines/built-in-compiler.js"),
};
const engines = {};
async function engine() {
  const id = $("engine").value;
  engines[id] ??= loaders[id]().then((m) => m.createEngine($("simulator"), log));
  return engines[id];
}

async function action(name, work) {
  const start = performance.now();
  for (const b of document.querySelectorAll("button")) b.disabled = true;
  log(`${name} ...`);
  try {
    const result = await work();
    log(`${name}: OK after ${((performance.now() - start) / 1000).toFixed(1)} s`);
    return result;
  } catch (error) {
    console.error(error);
    log(`${name}: FAILED after ${((performance.now() - start) / 1000).toFixed(1)} s: ${error.message}`);
  } finally {
    for (const b of document.querySelectorAll("button")) b.disabled = false;
  }
}

async function build() {
  const hex = await (await engine()).build(files());
  if (!hex?.startsWith(":")) throw new Error("The result is not a micro:bit file");
  log(`File: ${Math.round(hex.length / 1024)} KB`);
  return hex;
}

$("run").onclick = () => action("Run", async () => (await engine()).run(files()));
$("stop").onclick = () => action("Stop", async () => (await engine()).stop());
$("build").onclick = () => action("Make file", async () => (window.lastHex = await build()));
$("usb").onclick = () =>
  action("Send to micro:bit", async () => {
    await connect();
    const hex = await build();
    await send(hex, (stage, part) => part === undefined && log(`USB: ${stage}`));
  });
