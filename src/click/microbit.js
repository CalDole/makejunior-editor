// A drawn micro:bit that only imitates the blocks. It is not the MakeCode simulator.
import { blockTypes, drawLogo, eventOf, svg } from "./blocks.js";
import { isEnd, isScript } from "./model.js";
import { playSound, stopSound } from "./sounds.js";

const pictures = {
  Heart: ".#.#. ##### ##### .###. ..#..",
  Happy: "..... .#.#. ..... #...# .###.",
  Sad: "..... .#.#. ..... .###. #...#",
  Star: "..#.. ##### .###. .#.#. #...#",
  North: "..#.. .###. #.#.# ..#.. ..#..",
  South: "..#.. ..#.. #.#.# .###. ..#..",
  West: "..#.. .#... ##### .#... ..#..",
  East: "..#.. ...#. ##### ...#. ..#..",
};
// Pictures appear at once on a micro:bit. Here each step stays lit long enough to be seen.
const SHORTEST_STEP = 450;
// As in the car extension.
const POWER = { Slow: 30, Medium: 50, Fast: 80 };
const REST_AFTER_DRIVING = 100;
// While the motor is on, the next blocks must not come much later than on a real car.
const STEP_WHILE_DRIVING = 100;

export function drawMicrobit() {
  const leds = [];
  const board = svg("svg", { class: "microbit" });
  const screen = svg("g", { class: "screen" });
  board.append(svg("rect", { x: 5, y: 5, width: 250, height: 200, rx: 22, fill: "#1d2528" }));
  for (let i = 0; i < 25; i++) {
    const led = svg("rect", {
      class: "led", x: 84 + (i % 5) * 21, y: 48 + Math.floor(i / 5) * 21, width: 9, height: 15, rx: 2,
    });
    leds.push(led);
    screen.append(led);
  }
  board.append(screen);
  for (let i = 0; i < 5; i++) {
    board.append(svg("circle", { class: "pin", cx: 36 + i * 47, cy: 180, r: 13, fill: "#d9b13b" }));
    board.append(svg("circle", { class: "pin", cx: 36 + i * 47, cy: 180, r: 6, fill: "#fff" }));
  }
  const drawButton = (name, x) => {
    const button = svg("g", { class: `push button-${name.toLowerCase()}`, role: "button", tabindex: 0, "aria-label": `Button ${name}` });
    button.append(
      svg("circle", { class: "halo", cx: x, cy: 90, r: 27 }),
      svg("rect", { x: x - 20, y: 70, width: 40, height: 40, rx: 6, fill: "#b9c0c4" }),
      svg("circle", { class: "knob", cx: x, cy: 90, r: 13 }),
      svg("text", { class: "letter", x, y: 128 }, name)
    );
    board.append(button);
    return button;
  };
  const drawTouchLogo = () => {
    const button = svg("g", { class: "push button-logo", role: "button", tabindex: 0, "aria-label": "Logo" });
    const logo = drawLogo();
    logo.setAttribute("transform", "translate(130 26) scale(1.35)");
    button.append(
      svg("rect", { x: 80, y: 7, width: 100, height: 38, rx: 10, fill: "transparent" }), // more room for a finger
      svg("rect", { class: "halo", x: 101, y: 7, width: 58, height: 38, rx: 19 }),
      logo
    );
    board.append(button);
    return button;
  };
  const buttons = { A: drawButton("A", 42), B: drawButton("B", 218), Logo: drawTouchLogo() };
  // As a low strip it only has the buttons and the screen, to make room for the play mat.
  // The logo is above them, but only when a program uses it.
  const strip = (on, withLogo) => {
    board.classList.toggle("strip", on);
    board.classList.toggle("with-logo", withLogo);
    board.setAttribute("viewBox", !on ? "0 0 260 210" : withLogo ? "0 0 260 112" : "0 0 260 78");
  };
  strip(false);
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  return {
    board,
    buttons,
    strip,
    // Moves the drawn board as a child would move a real one.
    move(event) {
      if (still.matches) return;
      const turns = { "onTilt:Left": [0, -16, -16, 0], "onTilt:Right": [0, 16, 16, 0] }[event];
      board.animate(
        turns
          ? turns.map((angle) => ({ transform: `rotate(${angle}deg)` }))
          : [0, -12, 12, -12, 12, -12, 12, 0].map((x) => ({ transform: `translateX(${x}px)` })),
        { duration: turns ? 900 : 500, easing: "ease-in-out" }
      );
    },
    // Shows a picture by its name. Without a name the screen is wiped.
    show(name) {
      const dots = (pictures[name] ?? "").replaceAll(" ", "");
      leds.forEach((led, i) => led.classList.toggle("on", dots[i] === "#"));
    },
  };
}

// view: { showsArrows(), sent(color), waiting(blockIds, events), running(blockId, on, milliseconds), ended() }
export function createPlayer(microbit, mat, sensors, view) {
  let current = null;

  const pause = (time) => new Promise((resolve) => setTimeout(resolve, time));

  // Resolves when the sensor says yes or the program is stopped.
  // Until then the view is told what to do on the micro:bit.
  async function watch(play, sensor) {
    const event = `sensor:${sensor}`;
    play.watched.push(event);
    showWaiting(play);
    while (play === current && !sensors.sees(sensor)) await pause(20);
    play.watched.splice(play.watched.indexOf(event), 1);
    if (play === current) showWaiting(play);
  }

  // As in the extension: the sensor is watched all the time, then the round is finished.
  // When the sensor says yes from the beginning, there is no round at all.
  async function runUntil(play, block) {
    let seen = sensors.sees(block.value);
    if (seen) return pause(shortestStep());
    watch(play, block.value).then(() => (seen = true));
    while (!seen && play === current) await runRound(play, block.lanes[0]);
  }

  async function runTimes(play, block) {
    for (let i = 0; i < block.value && play === current; i++) await runRound(play, block.lanes[0]);
  }

  // The sensor is looked at once, when the script comes to the fork.
  const runFork = (play, block) => runRound(play, block.lanes[sensors.sees(block.value) ? 0 : 1]);

  // A faster car needs less time for the same distance.
  async function runDrive(play, block) {
    const { drive, time } = blockTypes[block.type];
    const duration = (block.value * time * POWER.Medium) / play.power;
    const arrows = view.showsArrows();
    mat.drive(block.type, block.value, duration);
    if (arrows) microbit.show(drive);
    await pause(duration);
    if (play !== current) return;
    if (arrows) microbit.show();
    await pause(REST_AFTER_DRIVING);
  }

  function runMotor(play, on) {
    mat.motor(on, (blockTypes.forward.time * POWER.Medium) / play.power);
    if (view.showsArrows()) microbit.show(on ? blockTypes.forward.drive : undefined);
  }

  async function runScript(play, row) {
    const steps = row.blocks.slice(1);
    if (!steps.length || !isEnd(steps.at(-1))) return runBlocks(play, steps);
    const end = steps.pop();
    view.running(end.id, true);
    while (play === current) await runRound(play, steps);
  }

  const shortestStep = () => (mat.isMotorOn() ? STEP_WHILE_DRIVING : SHORTEST_STEP);

  // Once through the blocks of a loop. Without blocks it still takes some time.
  const runRound = (play, blocks) => (blocks.length ? runBlocks(play, blocks) : pause(shortestStep()));

  async function runBlocks(play, blocks) {
    for (const block of blocks) {
      view.running(block.id, true, block.type === "wait" ? block.value * 100 : 0);
      const { lanes, drive } = blockTypes[block.type];
      if (lanes || drive) {
        await ({ repeat: runTimes, repeatUntil: runUntil, fork: runFork }[block.type] ?? runDrive)(play, block);
        if (play !== current) return;
        view.running(block.id, false);
        continue;
      }
      if (block.type === "motor") runMotor(play, block.value === "On");
      let time = shortestStep();
      if (block.type === "picture") microbit.show(block.value);
      if (block.type === "clear") microbit.show();
      if (block.type === "sendMessage") view.sent(block.value);
      if (block.type === "lights") mat.lights(block.value === "On");
      if (block.type === "speed") play.power = POWER[block.value];
      if (block.type === "sound") time = playSound(block.value);
      if (block.type === "wait") time = block.value * 100;
      await Promise.all([pause(time), block.type === "waitUntil" && watch(play, block.value)]);
      if (play !== current) return;
      view.running(block.id, false);
    }
  }

  const held = new Set(); // "while held" events whose button is down

  // At least one round. After letting go, the round is finished, as in the extension.
  async function runWhileHeld(play, event, row) {
    do {
      await (row.blocks.length > 1 ? runScript(play, row) : pause(SHORTEST_STEP));
    } while (play === current && held.has(event));
  }

  // Runs scripts side by side. Resolves to false when the program was stopped meanwhile.
  async function runScripts(play, rows, run = (row) => runScript(play, row)) {
    await Promise.all(rows.map(run));
    return play === current;
  }

  // Scripts whose event has not happened yet, or that are done and wait again.
  function showWaiting(play) {
    const events = [...play.scripts.keys()].filter((event) => !play.busy.has(event));
    const caps = events.flatMap((event) => play.scripts.get(event).map((row) => row.blocks[0].id));
    view.waiting(caps, [...events, ...play.watched]);
  }

  function stop() {
    if (!current) return;
    current = null;
    mat.stop();
    stopSound();
    view.waiting([], []);
    view.ended();
  }

  return {
    stop,
    isPlaying: () => !!current,
    // Returns false when there is no script to play.
    play(state) {
      stop();
      const scripts = state.rows.filter(isScript);
      if (!scripts.length) return false;
      microbit.show();
      mat.reset();
      // watched: sensors that a script is waiting for.
      // busy: events whose scripts are running. They are ignored until the scripts are done.
      const play = { scripts: new Map(), busy: new Set(), watched: [], power: POWER.Medium };
      for (const row of scripts) {
        const event = eventOf(row.blocks[0]);
        play.scripts.set(event, [...(play.scripts.get(event) ?? []), row]);
      }
      const atStart = play.scripts.get("onStart") ?? [];
      play.scripts.delete("onStart");
      current = play;
      showWaiting(play);
      runScripts(play, atStart).then((finished) => {
        // A program that waits for an event or repeats forever never ends by itself.
        // A car whose motor is still on drives on, like a real one.
        if (finished && !play.scripts.size && !mat.isMotorOn()) stop();
      });
      return true;
    },
    // Tells that a button went down or up.
    hold(button, down) {
      const event = `whileHeld:${button}`;
      if (!down) return held.delete(event);
      held.add(event);
      this.trigger(event);
    },
    hasScriptFor: (event) => !!current?.scripts.has(event),
    // Returns false when nothing is being played.
    async trigger(event) {
      const play = current;
      if (!play) return false;
      if (play.busy.has(event) || !play.scripts.has(event)) return true;
      play.busy.add(event);
      showWaiting(play);
      const run = event.startsWith("whileHeld:")
        ? (row) => runWhileHeld(play, event, row)
        : (row) => runScript(play, row);
      if (await runScripts(play, play.scripts.get(event), run)) {
        play.busy.delete(event);
        showWaiting(play);
      }
      return true;
    },
  };
}
