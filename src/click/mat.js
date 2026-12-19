// The play mat: a drawn car, seen from above, that imitates the driving blocks.
// It shows the idea. A real car drives less exactly.
import { svg } from "./blocks.js";

// One car length is one square of the mat.
const LENGTH = 40;
const MAT_WIDTH = 304;
const MAT_HEIGHT = 240;
// From here the car can drive almost four lengths forward and one back.
const START = { x: MAT_WIDTH / 2, y: 178, angle: 0 };
// The middle of the car stays this far away from the wall.
const CLOSEST = LENGTH / 2 + 2;

// What one step changes: lengths forward, degrees to the right.
const steps = {
  forward: { lengths: 1 },
  back: { lengths: -1 },
  turnLeft: { degrees: -90 },
  turnRight: { degrees: 90 },
};

const between = (n, size) => Math.max(CLOSEST, Math.min(size - CLOSEST, n));

function drawCar() {
  const rect = (x, y, width, height, rx, fill) => svg("rect", { x, y, width, height, rx, fill });
  const light = (x) => svg("path", { class: "beam", d: `M${x} -18 l-9 -34 h18 Z` });
  return svg("g", { class: "car" },
    light(-8), light(8),
    rect(-16, -14, 5, 10, 2, "#222"), rect(11, -14, 5, 10, 2, "#222"),
    rect(-16, 6, 5, 10, 2, "#222"), rect(11, 6, 5, 10, 2, "#222"),
    rect(-13, -19, 26, 38, 7, "#e53935"),
    rect(-9, -10, 18, 8, 3, "#bfe3f5"), rect(-9, 10, 18, 5, 2, "#bfe3f5"),
    rect(-11, -19, 6, 4, 2, "#fff3b0"), rect(5, -19, 6, 4, 2, "#fff3b0")
  );
}

export function createMat() {
  const car = drawCar();
  const place = svg("g", {}, car);
  const wall = svg("rect", {
    class: "wall", x: 3, y: 3, width: MAT_WIDTH - 6, height: MAT_HEIGHT - 6, rx: 12,
  });
  // The squares are placed so that the car starts in the middle of one.
  const lines = [];
  for (let x = (START.x + LENGTH / 2) % LENGTH; x < MAT_WIDTH; x += LENGTH) lines.push(`M${x} 0 V${MAT_HEIGHT}`);
  for (let y = (START.y + LENGTH / 2) % LENGTH; y < MAT_HEIGHT; y += LENGTH) lines.push(`M0 ${y} H${MAT_WIDTH}`);
  const view = svg("svg", { viewBox: `0 0 ${MAT_WIDTH} ${MAT_HEIGHT}`, class: "mat", "aria-hidden": true },
    wall, svg("path", { class: "squares", d: lines.join(" ") }), place);

  let pose = START;
  let motion = null; // { from, lengths, degrees, begin, time, bumped }

  function draw() {
    place.setAttribute("transform", `translate(${pose.x} ${pose.y}) rotate(${pose.angle})`);
  }

  // Moves the car to where it has to be by now.
  function update() {
    if (!motion) return;
    const { from, lengths = 0, degrees = 0, begin, time } = motion;
    const part = Math.min(1, (performance.now() - begin) / time);
    const direction = (from.angle * Math.PI) / 180;
    const way = lengths * LENGTH * part;
    const x = from.x + Math.sin(direction) * way;
    const y = from.y - Math.cos(direction) * way;
    pose = { x: between(x, MAT_WIDTH), y: between(y, MAT_HEIGHT), angle: from.angle + degrees * part };
    if (!motion.bumped && Math.hypot(pose.x - x, pose.y - y) > 1) {
      motion.bumped = true;
      wall.animate([{ stroke: "#ff5252", strokeWidth: 14 }, {}], 500);
      car.animate([0, -3, 3, -2, 0].map((dx) => ({ transform: `translateX(${dx}px)` })), 250);
    }
    if (part === 1) motion = null;
    draw();
  }
  function tick() {
    update();
    if (motion) requestAnimationFrame(tick);
  }

  const lights = (on) => car.classList.toggle("lit", on);
  const stop = () => {
    update();
    motion = null;
  };
  draw();
  return {
    view,
    lights,
    stop,
    // Back to the start, with the lights off.
    reset() {
      motion = null;
      pose = START;
      lights(false);
      draw();
    },
    // Begins to drive. When another command is still driving, this one takes over.
    // At the wall the car stays for the rest of the time, as a real one would.
    drive(type, count, time) {
      stop();
      const { lengths = 0, degrees = 0 } = steps[type];
      motion = { from: pose, lengths: lengths * count, degrees: degrees * count, begin: performance.now(), time };
      requestAnimationFrame(tick);
    },
  };
}
