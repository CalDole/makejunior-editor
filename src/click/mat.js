// The play mat: a drawn car, seen from above, that imitates the driving blocks.
// It shows the idea. A real car drives less exactly.
import { svg } from "./blocks.js";

// One car length is one square of the mat.
const LENGTH = 40;
const MAT_WIDTH = 304;
const MAT_HEIGHT = 240;
// From here the car can drive almost four lengths forward and one back.
const START = { x: MAT_WIDTH / 2, y: 178, angle: 0 };
// The middle of the car stays this far away from the wall and the obstacle.
const CLOSEST = LENGTH / 2 + 2;
// From the column where the car starts, the obstacle is just close enough to be seen.
const OBSTACLE = { x: 62, y: 82, width: 30, height: 30 };
// A closed line around the start.
const LINE = { x: 37, y: 37, width: 230, height: 172, rx: 42 };
const LINE_WIDTH = 9;
// Where the car looks for the line: in front, left and right of its middle.
const EYES = { ahead: 15, aside: 6 };
// A wall this close ahead is seen. On a real car it is 15 cm.
const WALL_SEEN = LENGTH;
const ENDLESS = 1000; // lengths

// What one step changes: lengths forward, degrees to the right.
const steps = {
  forward: { lengths: 1 },
  back: { lengths: -1 },
  turnLeft: { degrees: -90 },
  turnRight: { degrees: 90 },
};

const ahead = ({ x, y, angle }, way) => {
  const direction = (angle * Math.PI) / 180;
  return { x: x + Math.sin(direction) * way, y: y - Math.cos(direction) * way };
};

// How far a point is outside a rectangle.
const outside = (value, from, size) => Math.max(from - value, 0, value - from - size);
function isFree({ x, y }) {
  const edge = Math.min(x, y, MAT_WIDTH - x, MAT_HEIGHT - y);
  const { x: left, y: top, width, height } = OBSTACLE;
  const block = Math.hypot(outside(x, left, width), outside(y, top, height));
  return Math.min(edge, block) > CLOSEST - 0.1;
}

// How far the car can drive, forward for side 1 and back for side -1.
function freeWay(pose, side) {
  let way = 0;
  while (isFree(ahead(pose, side * (way + 1)))) way++;
  return way;
}

function isOnLine({ x, y }) {
  const { x: left, y: top, width, height, rx } = LINE;
  const dx = outside(x, left + rx, width - 2 * rx);
  const dy = outside(y, top + rx, height - 2 * rx);
  return Math.abs(Math.hypot(dx, dy) - rx) <= LINE_WIDTH / 2;
}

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
    wall, svg("path", { class: "squares", d: lines.join(" ") }),
    svg("rect", { class: "line", ...LINE, "stroke-width": LINE_WIDTH }),
    svg("rect", { class: "obstacle", ...OBSTACLE, rx: 4 }), place);

  let pose = START;
  let motion = null; // { from, lengths, degrees, free, begin, time, bumped, motor }

  function draw() {
    place.setAttribute("transform", `translate(${pose.x} ${pose.y}) rotate(${pose.angle})`);
  }

  // Moves the car to where it has to be by now.
  function update() {
    if (!motion) return;
    const { from, lengths, degrees, free, begin, time } = motion;
    const part = Math.min(1, (performance.now() - begin) / time);
    const way = Math.abs(lengths) * LENGTH * part;
    pose = { ...ahead(from, Math.sign(lengths) * Math.min(way, free)), angle: from.angle + degrees * part };
    if (!motion.bumped && way > free + 1) {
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
  // Begins to move. When another command is still driving, this one takes over.
  function begin(move) {
    stop();
    const free = move.lengths ? freeWay(pose, Math.sign(move.lengths)) : 0;
    motion = { lengths: 0, degrees: 0, ...move, from: pose, free, begin: performance.now() };
    requestAnimationFrame(tick);
  }
  const sees = (look) => () => {
    update();
    return look();
  };
  const eye = (side) => {
    const front = ahead(pose, EYES.ahead);
    return isOnLine(ahead({ ...front, angle: pose.angle + 90 }, side * EYES.aside));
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
    // At the wall the car stays for the rest of the time, as a real one would.
    drive(type, count, time) {
      const { lengths = 0, degrees = 0 } = steps[type];
      begin({ lengths: lengths * count, degrees: degrees * count, time });
    },
    // Drives forward until the next command. `time` is for one length.
    motor(on, time) {
      if (on) begin({ lengths: ENDLESS, time: ENDLESS * time, motor: true });
      else stop();
    },
    isMotorOn: () => !!motion?.motor,
    sensors: {
      Wall: sees(() => freeWay(pose, 1) <= WALL_SEEN),
      Line: sees(() => eye(-1) || eye(1)),
      LineLeft: sees(() => eye(-1)),
      LineRight: sees(() => eye(1)),
    },
  };
}
