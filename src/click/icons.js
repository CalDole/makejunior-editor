// The pictures of the blocks, in full colour with a dark outline, on a 48 x 48 grid.
// Each one is the inside of an <svg viewBox="0 0 48 48">. Some take the colour of a message.
// Shared rules: the micro:bit is always drawn the same, hands are a white glove, the car is
// seen from above, and white arrows mean moving or doing again.

const D = "#2b2b2b"; // outline
const O = `stroke="${D}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"`;
const RED = "#e53935";
const LED = "#ff4b3e";
const LED_OFF = "#46525c";
const BOARD = "#20272e";

// The colours of the messages, as on the buttons next to the micro:bit.
export const messageColors = { Red: "#ef5350", Yellow: "#fdd835", Green: "#66bb6a", Blue: "#42a5f5" };

const round = (n) => Math.round(n * 100) / 100;
const point = (cx, cy, r, degrees) => [
  round(cx + r * Math.cos((degrees * Math.PI) / 180)),
  round(cy + r * Math.sin((degrees * Math.PI) / 180)),
];
const at = (inside, transform) => `<g transform="${transform}">${inside}</g>`;
const scaleAt = (inside, k, cx = 24, cy = 24) => at(inside, `translate(${cx} ${cy}) scale(${k}) translate(-24 -24)`);

// A line with a dark outline: drawn twice.
const limb = (d, color, width = 3.6) =>
  `<path d="${d}" fill="none" stroke="${D}" stroke-width="${width + 2.6}" stroke-linecap="round" stroke-linejoin="round"/>` +
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

// Thick white arrows with a dark outline: all outlines first, then all fills, so that arrows
// that share a part have no line across it. Each arrow is [path, [tip, left, right]].
function arrows(...list) {
  const points = (head) => head.map((p) => p.join(",")).join(" ");
  const outline = list.map(([d, head]) =>
    `<path d="${d}" fill="none" stroke="${D}" stroke-width="10.4" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<polygon points="${points(head)}" fill="${D}" stroke="${D}" stroke-width="3.6" stroke-linejoin="round"/>`);
  const fill = list.map(([d, head]) =>
    `<path d="${d}" fill="none" stroke="#fff" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<polygon points="${points(head)}" fill="#fff"/>`);
  return outline.join("") + fill.join("");
}

// An arrow along a circle, clockwise from angle `from` to angle `to` in degrees.
function arcArrow(cx, cy, r, from, to, size) {
  const radians = (to * Math.PI) / 180;
  const end = point(cx, cy, r, to);
  const tangent = [-Math.sin(radians), Math.cos(radians)];
  const normal = [Math.cos(radians), Math.sin(radians)];
  const tip = [round(end[0] + tangent[0] * size * 0.9), round(end[1] + tangent[1] * size * 0.9)];
  const left = [round(end[0] + normal[0] * size - tangent[0] * 2), round(end[1] + normal[1] * size - tangent[1] * 2)];
  const right = [round(end[0] - normal[0] * size - tangent[0] * 2), round(end[1] - normal[1] * size - tangent[1] * 2)];
  return [`M${point(cx, cy, r, from)} A${r} ${r} 0 0 1 ${point(cx, cy, r, to - 4)}`, [tip, left, right]];
}

// A small white arrow to the right, from x to x + 11.
const smallArrow = (x) =>
  `<path d="M${x} 24 H${x + 6}" stroke="${D}" stroke-width="6.6" stroke-linecap="round"/>` +
  `<polygon points="${x + 4.5},18 ${x + 11},24 ${x + 4.5},30" fill="${D}" stroke="${D}" stroke-width="3" stroke-linejoin="round"/>` +
  `<path d="M${x} 24 H${x + 6}" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>` +
  `<polygon points="${x + 4.5},18 ${x + 11},24 ${x + 4.5},30" fill="#fff"/>`;

const motion = (x, ys, length) =>
  ys.map((y) => `<path d="M${x} ${y}h${length}" stroke="${D}" stroke-width="2.4" stroke-linecap="round"/>`).join("");

// The micro:bit. `lit` are the numbers 0 to 24 of the lights that are on.
function microbit(lit) {
  let s =
    `<rect x="9" y="12" width="30" height="24" rx="3" fill="${BOARD}" ${O}/>` +
    `<ellipse cx="24" cy="15.3" rx="2.6" ry="1.3" fill="#e0b422"/>` +
    `<circle cx="12.6" cy="25" r="2" fill="#dfe4e8"/><circle cx="35.4" cy="25" r="2" fill="#dfe4e8"/>`;
  for (let i = 0; i < 25; i++) {
    const x = round(17.6 + (i % 5) * 3.2);
    const y = round(19.2 + Math.floor(i / 5) * 3.3);
    s += `<circle cx="${x}" cy="${y}" r="1" fill="${lit.includes(i) ? LED : LED_OFF}"/>`;
  }
  return s;
}
const smiling = microbit([6, 8, 16, 17, 18]);

// The 5 x 5 lights, as big as the picture: "#" is a light that is on.
function screen(rows) {
  let s = `<rect x="5" y="5" width="38" height="38" rx="6" fill="${BOARD}" ${O}/>`;
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      s += `<circle cx="${12 + x * 6}" cy="${12 + y * 6}" r="2.3" fill="${c === "#" ? LED : LED_OFF}"/>`;
    }),
  );
  return s;
}

// The car seen from above, front up.
function car(cx, cy, k = 1, color = RED) {
  return at(
    `<rect x="-11.5" y="-10" width="4.5" height="7" rx="1" fill="#222"/><rect x="7" y="-10" width="4.5" height="7" rx="1" fill="#222"/>` +
      `<rect x="-11.5" y="4" width="4.5" height="7" rx="1" fill="#222"/><rect x="7" y="4" width="4.5" height="7" rx="1" fill="#222"/>` +
      `<rect x="-8.5" y="-14" width="17" height="28" rx="5" fill="${color}" ${O}/>` +
      `<rect x="-6" y="-7.5" width="12" height="5" rx="1.5" fill="#b3e5fc" ${O}/>` +
      `<rect x="-5.5" y="6" width="11" height="3.5" rx="1" fill="#b3e5fc"/>` +
      `<circle cx="-5" cy="-12" r="1.5" fill="#fff176"/><circle cx="5" cy="-12" r="1.5" fill="#fff176"/>`,
    `translate(${cx} ${cy}) scale(${k})`,
  );
}

// The hand from the side, the finger pointing down to `tip`, and the button from the side.
const hand = (tip) =>
  `<path d="M31 4 L40 -6 L52 4 L42 13 Z" fill="#fff" ${O}/>` +
  `<rect x="15" y="10" width="7.5" height="${tip - 10}" rx="3.75" fill="#fff" ${O}/>` +
  `<rect x="15" y="3" width="25" height="18" rx="8" fill="#fff" ${O}/>` +
  `<path d="M29 9.5 h8 M28.5 14 h9 M29 18 h7" stroke="${D}" stroke-width="1.4" stroke-linecap="round"/>` +
  `<path d="M17 15 Q22 19 27 16" fill="none" stroke="${D}" stroke-width="1.4" stroke-linecap="round"/>`;
const button = (top) =>
  `<rect x="7" y="40" width="34" height="6" rx="2" fill="#555" ${O}/>` +
  `<rect x="12" y="${top}" width="24" height="${40 - top}" rx="2" fill="${RED}" ${O}/>`;

const letter = (x, y, color, k = 1) =>
  at(`<rect x="0" y="0" width="17" height="12" rx="1.5" fill="${color}" ${O}/><polyline points="0,0 8.5,6.5 17,0" fill="none" ${O}/>`,
    `translate(${x} ${y}) scale(${k})`);

// Two small grey eighth notes next to the sound, rising, or falling for a sad sound.
function withNotes(picture, falling = false) {
  const grey = "#6f7a82";
  const note = (x, y) =>
    `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="1.85" transform="rotate(-20 ${x} ${y})" fill="${grey}"/>` +
    `<path d="M${x + 2.1} ${y - 0.4} V${y - 8.5} q2.6 2 1.8 5.5" fill="none" stroke="${grey}" stroke-width="1.5" stroke-linecap="round"/>`;
  const [first, second] = falling ? [23, 31] : [31, 23];
  return scaleAt(picture, 0.68, 17, 26) + note(34, first) + note(43, second);
}

const star = (cx, cy, r) => {
  const points = [];
  for (let i = 0; i < 10; i++) points.push(point(cx, cy, i % 2 ? r * 0.45 : r, -90 + i * 36).join(","));
  return `<polygon points="${points.join(" ")}" fill="#fff59d" ${O}/>`;
};
const binoculars =
  `<rect x="6" y="12" width="15" height="26" rx="6" fill="#455a64" ${O}/><rect x="27" y="12" width="15" height="26" rx="6" fill="#455a64" ${O}/>` +
  `<rect x="19" y="17" width="10" height="9" rx="2" fill="#37474f" ${O}/>` +
  `<circle cx="13.5" cy="31" r="5.5" fill="#4fc3f7" ${O}/><circle cx="34.5" cy="31" r="5.5" fill="#4fc3f7" ${O}/>`;
const squareLoop = ["M16 9 H34 A5 5 0 0 1 39 14 V34 A5 5 0 0 1 34 39 H14 A5 5 0 0 1 9 34 V23", [[9, 10], [1.5, 20], [16.5, 20]]];
const quarterTurn = ["M15 23 A13 13 0 0 1 28 10", [[38, 10], [29.5, 3], [29.5, 17]]];
const carFront = (lights) =>
  `<path d="M12 18 L16 8 H32 L36 18 Z" fill="#b3e5fc" ${O}/>` +
  `<rect x="8" y="34" width="7" height="6" rx="1.5" fill="#222"/><rect x="33" y="34" width="7" height="6" rx="1.5" fill="#222"/>` +
  `<rect x="5" y="17" width="38" height="18" rx="6" fill="${RED}" ${O}/>` +
  `<rect x="19" y="23" width="10" height="5" rx="1" fill="#455a64"/>` +
  `<circle cx="12.5" cy="25.5" r="4.2" fill="${lights ? "#fff59d" : "#616161"}" ${O}/>` +
  `<circle cx="35.5" cy="25.5" r="4.2" fill="${lights ? "#fff59d" : "#616161"}" ${O}/>` +
  (lights ? `<polygon points="10,29 2,47 19,47 15,29" fill="#fff176" opacity=".85"/><polygon points="33,29 29,47 46,47 38,29" fill="#fff176" opacity=".85"/>` : "");
const animal = (parts) => parts.join("");
const octagon = (r) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => point(24, 24, r, 22.5 + i * 45).join(",")).join(" ");

const drawings = {
  // ---------- start blocks ----------
  start:
    `<path d="M14 9 C21 4 28 13 38 8 L38 25 C28 30 21 21 14 26 Z" fill="#2fbf4a" ${O}/>` +
    limb("M13 7 V43", "#8d6e63", 2.6) +
    `<circle cx="13" cy="6" r="2.4" fill="#e0b422" ${O}/>`,
  press:
    button(31) + hand(30) +
    `<path d="M11 27 L7 23.5 M26 27 L30 23.5 M9 31 H4.5 M28 31 H32.5" stroke="${D}" stroke-width="2.2" stroke-linecap="round"/>`,
  hold:
    button(35.5) + hand(34.5) +
    `<path d="M8 30 Q5 34.5 8 39 M40 30 Q43 34.5 40 39 M4 28 Q0 34.5 4 41 M44 28 Q48 34.5 44 41" fill="none" stroke="${D}" stroke-width="2.2" stroke-linecap="round"/>`,
  shake:
    scaleAt(smiling, 0.82) +
    `<polyline points="8,12 4,17 8,22 4,27 8,32 4,37" fill="none" stroke="${D}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>` +
    `<polyline points="40,12 44,17 40,22 44,27 40,32 44,37" fill="none" stroke="${D}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`,
  tilt:
    at(scaleAt(smiling, 0.85), "rotate(-24 24 27)") +
    `<path d="M33 6 Q40 7 43 14" fill="none" stroke="${D}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M37 3 Q44 5 46 11" fill="none" stroke="${D}" stroke-width="2" stroke-linecap="round" opacity=".6"/>` +
    `<path d="M4 43 H44" stroke="#8d6e63" stroke-width="2.4" stroke-linecap="round"/>`,
  tiltLeft: at(scaleAt(smiling, 0.95), "rotate(-25 24 26)"),
  tiltRight: at(scaleAt(smiling, 0.95), "rotate(25 24 26)"),
  messageGet: (color = messageColors.Red) => letter(1.5, 18.5, color, 0.9) + smallArrow(18) + scaleAt(smiling, 0.62, 37.5, 24),

  // ---------- the micro:bit ----------
  pictureHeart: screen([".#.#.", "#####", "#####", ".###.", "..#.."]),
  pictureHappy: screen([".....", ".#.#.", ".....", "#...#", ".###."]),
  pictureSad: screen([".....", ".#.#.", ".....", ".###.", "#...#"]),
  pictureStar: screen(["..#..", ".###.", "#####", ".###.", ".#.#."]),
  clear:
    scaleAt(screen([".....", ".....", ".....", ".....", "....."]), 0.85, 20, 20) +
    at(`<rect x="-11" y="-7" width="22" height="14" rx="4" fill="#ffd54f" ${O}/>` +
      `<circle cx="-5" cy="-1" r="1.5" fill="#e0a800"/><circle cx="2" cy="2" r="1.6" fill="#e0a800"/><circle cx="6" cy="-3" r="1.2" fill="#e0a800"/>`,
      "translate(33 34) rotate(-20)") +
    `<path d="M12 10 l1.4 3.6 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4z" fill="#fff"/>`,
  sound:
    `<polygon points="7,19 15,19 24,10 24,38 15,29 7,29" fill="#eceff1" ${O}/>` +
    `<path d="M29 18 Q33 24 29 30 M34 13 Q40.5 24 34 35" fill="none" stroke="${D}" stroke-width="2.8" stroke-linecap="round"/>`,
  soundBell: withNotes(
    `<path d="M24 8 C15 8 13.5 17 13.5 25 L10 33 H38 L34.5 25 C34.5 17 33 8 24 8 Z" fill="#f9c74f" ${O}/>` +
    `<circle cx="24" cy="37" r="3.4" fill="#f9c74f" ${O}/><circle cx="24" cy="6.5" r="2.2" fill="#f9c74f" ${O}/>` +
    `<path d="M6 14 Q4 20 6 26 M42 14 Q44 20 42 26" fill="none" stroke="${D}" stroke-width="2.2" stroke-linecap="round"/>`),
  soundParty: withNotes(
    `<polygon points="6,43 17,20 29,32" fill="#ab47bc" ${O}/>` +
    `<path d="M10.5 34 L19 38 M13.5 27.5 L24 33" stroke="#fdd835" stroke-width="2.4"/>` +
    `<path d="M23 21 Q26 12 33 13 Q38 14 40 8" fill="none" stroke="#29b6f6" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M28 27 Q35 22 39 27 Q43 32 45 28" fill="none" stroke="#ef5350" stroke-width="2.4" stroke-linecap="round"/>` +
    `<rect x="30" y="17" width="4" height="4" fill="#66bb6a" transform="rotate(20 32 19)"/>` +
    `<circle cx="21" cy="12" r="2" fill="#ffa726"/><circle cx="42" cy="18" r="2" fill="#fdd835"/><circle cx="37" cy="36" r="1.8" fill="#29b6f6"/>`),
  soundJump: withNotes(
    `<ellipse cx="24" cy="30" rx="17" ry="12" fill="#66bb6a" ${O}/>` +
    `<circle cx="14.5" cy="18" r="6.5" fill="#66bb6a" ${O}/><circle cx="33.5" cy="18" r="6.5" fill="#66bb6a" ${O}/>` +
    `<circle cx="14.5" cy="17.5" r="3.8" fill="#fff"/><circle cx="33.5" cy="17.5" r="3.8" fill="#fff"/>` +
    `<circle cx="15.3" cy="18" r="1.8" fill="${D}"/><circle cx="32.7" cy="18" r="1.8" fill="${D}"/>` +
    `<path d="M14 30 Q24 38 34 30" fill="none" ${O} stroke-width="2.2"/>` +
    `<path d="M4 46 Q8 40 12 46 M36 46 Q40 40 44 46" fill="none" stroke="${D}" stroke-width="2" stroke-linecap="round"/>`),
  soundSad: withNotes(
    `<circle cx="24" cy="25" r="16" fill="#ffd54f" ${O}/>` +
    `<path d="M15 19 l5 -2.2 M33 19 l-5 -2.2" stroke="${D}" stroke-width="2.2" stroke-linecap="round"/>` +
    `<circle cx="19" cy="24" r="1.9" fill="${D}"/><circle cx="29" cy="24" r="1.9" fill="${D}"/>` +
    `<path d="M17 34 Q24 28 31 34" fill="none" stroke="${D}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M16 27 q-3 5 0 7 q3 -2 0 -7z" fill="#42a5f5" ${O} stroke-width="1.2"/>`, true),
  wait:
    `<rect x="20.5" y="4" width="7" height="5" rx="1.5" fill="#b0bec5" ${O}/><rect x="22.5" y="8.5" width="3" height="4" fill="#b0bec5" ${O}/>` +
    `<circle cx="24" cy="28" r="15.5" fill="#fff" ${O} stroke-width="2.4"/>` +
    [0, 90, 180, 270].map((a) => `<path d="M${point(24, 28, 11.5, a)} L${point(24, 28, 13.5, a)}" stroke="${D}" stroke-width="2" stroke-linecap="round"/>`).join("") +
    `<path d="M24 28 L24 17.5" stroke="${RED}" stroke-width="2.8" stroke-linecap="round"/><path d="M24 28 L30 31" stroke="${D}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="24" cy="28" r="2" fill="${D}"/>`,
  waitUntil:
    binoculars +
    `<rect x="8.5" y="7" width="10" height="6" rx="2" fill="#263238" ${O}/><rect x="29.5" y="7" width="10" height="6" rx="2" fill="#263238" ${O}/>` +
    `<circle cx="12" cy="29.5" r="1.6" fill="#fff"/><circle cx="33" cy="29.5" r="1.6" fill="#fff"/>`,
  repeat: arrows(squareLoop),
  repeatUntil: arrows(squareLoop) + scaleAt(binoculars, 0.5),
  forever: arrows(...[0, 1, 2, 3, 4, 5].map((i) => arcArrow(24, 24, 16, i * 60 - 80, i * 60 - 42, 4.6))),
  fork:
    `<rect x="21.5" y="12" width="5" height="33" fill="#8d6e63" ${O}/>` +
    at(`<path d="M8 -5 H34 L40 0 L34 5 H8 Z" fill="#d7a36d" ${O}/>`, "translate(0 12) rotate(-14 24 0)") +
    at(`<path d="M8 -5 H34 L40 0 L34 5 H8 Z" fill="#d7a36d" ${O}/>`, "translate(0 28) rotate(14 24 0)"),

  // ---------- the car ----------
  forward: car(24, 33) + arrows(["M24 17 V11", [[24, 2], [16.5, 10], [31.5, 10]]]),
  back: car(24, 15) + arrows(["M24 31 V37", [[24, 46], [16.5, 38], [31.5, 38]]]),
  turnLeft: at(car(15, 36, 0.8) + arrows(quarterTurn), "translate(48 0) scale(-1 1)"),
  turnRight: car(15, 36, 0.8) + arrows(quarterTurn),
  speed:
    `<path d="M5 35 A19 19 0 0 1 43 35 Z" fill="#fff" ${O} stroke-width="2.2"/>` +
    [[185, 238, "#66bb6a"], [242, 298, "#fdd835"], [302, 355, "#ef5350"]].map(([from, to, color]) =>
      `<path d="M${point(24, 35, 14.5, from)} A14.5 14.5 0 0 1 ${point(24, 35, 14.5, to)}" fill="none" stroke="${color}" stroke-width="5"/>`).join("") +
    `<path d="M24 35 L${point(24, 35, 13, 305)}" stroke="${D}" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="35" r="3.2" fill="${D}"/>`,
  speedSlow: animal([
    `<rect x="12" y="31" width="6" height="8" rx="2.5" fill="#a5d6a7" ${O}/><rect x="29" y="31" width="6" height="8" rx="2.5" fill="#a5d6a7" ${O}/>`,
    `<circle cx="41" cy="29" r="5" fill="#a5d6a7" ${O}/><circle cx="42.5" cy="27.5" r="1" fill="${D}"/>`,
    `<path d="M7 33 L3 36 L8 35.5 Z" fill="#a5d6a7" ${O}/>`,
    `<path d="M6 34 A17 15 0 0 1 40 34 Z" fill="#43a047" ${O}/>`,
    `<path d="M17 21 L23 18 L29 21 L29 28 L23 31 L17 28 Z M17 21 L12 26 M29 21 L34 26 M23 31 V34" fill="none" stroke="#2e7d32" stroke-width="1.5"/>`,
  ]),
  speedMedium: animal([
    limb("M13 30 L11 42 M18 31 L21 42 M28 31 L25 42 M32 30 L35 42", "#c68642", 3.6),
    limb("M9 25 Q4 20 6 13", "#c68642", 3),
    `<ellipse cx="22" cy="27" rx="13" ry="7.5" fill="#c68642" ${O}/>`,
    `<circle cx="36" cy="17" r="7" fill="#c68642" ${O}/>`,
    `<ellipse cx="42" cy="20.5" rx="4.5" ry="3.2" fill="#e0b080" ${O}/><circle cx="45.5" cy="19.5" r="1.5" fill="${D}"/>`,
    `<ellipse cx="32" cy="16" rx="3" ry="6.5" fill="#8d5524" ${O} transform="rotate(20 32 16)"/>`,
    `<circle cx="37.5" cy="15" r="1.2" fill="${D}"/>`,
  ]),
  speedFast: animal([
    motion(0, [15, 34], 5),
    limb("M32 27 L40 31 L46 30 M29 28 L36 35 L42 37 M14 28 L7 33 L2 32 M17 28 L12 36 L6 38", "#f9c74f", 3.2),
    limb("M9 23 Q4 22 3 15", "#f9c74f", 2.6),
    `<ellipse cx="22" cy="24" rx="15" ry="6.5" fill="#f9c74f" ${O}/>`,
    `<circle cx="39" cy="18" r="5.5" fill="#f9c74f" ${O}/><path d="M36 13.5 L37 10.5 L39.5 13" fill="#f9c74f" ${O} stroke-width="1.4"/>`,
    `<circle cx="40.5" cy="17" r="1.1" fill="${D}"/><path d="M40 18.5 Q41 21 43 22" stroke="${D}" stroke-width="1.2" fill="none"/>`,
    [[14, 22], [19, 26], [24, 21], [29, 25], [17, 19], [27, 28], [11, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#6d4c41"/>`).join(""),
  ]),
  motor:
    motion(1, [16, 24, 32], 7) +
    `<circle cx="29" cy="24" r="16" fill="#263238" ${O}/><circle cx="29" cy="24" r="8.5" fill="#b0bec5" ${O}/>` +
    [0, 72, 144, 216, 288].map((a) => `<path d="M29 24 L${point(29, 24, 8, a)}" stroke="#607d8b" stroke-width="1.8"/>`).join("") +
    `<circle cx="29" cy="24" r="2.6" fill="#455a64"/>` +
    `<path d="M${point(29, 24, 12.5, 200)} A12.5 12.5 0 0 1 ${point(29, 24, 12.5, 250)}" fill="none" stroke="#90a4ae" stroke-width="1.6"/>`,
  go:
    `<circle cx="24" cy="24" r="20" fill="#43a047" ${O} stroke-width="2"/>` +
    `<circle cx="24" cy="24" r="16.5" fill="none" stroke="#fff" stroke-width="2.2"/>`,
  stop:
    `<polygon points="${octagon(20)}" fill="${RED}" ${O} stroke-width="2"/>` +
    `<polygon points="${octagon(16.5)}" fill="none" stroke="#fff" stroke-width="2.2"/>`,
  lights: carFront(true),
  lightsOff: carFront(false),
  messageSend: (color = messageColors.Red) => scaleAt(smiling, 0.62, 10.5, 24) + smallArrow(19.5) + letter(32, 18.5, color, 0.9),

  // ---------- sensors ----------
  dark:
    `<circle cx="24" cy="24" r="21" fill="#283593" ${O}/>` +
    `<path d="M27 9 A15 15 0 1 0 38 33 A12 12 0 1 1 27 9 Z" fill="#ffe082" ${O}/>` +
    star(35, 14, 4) + star(38, 24, 2.8),
  bright:
    [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M${point(24, 24, 13.5, a)} L${point(24, 24, 20, a)}" stroke="#f9a825" stroke-width="3.4" stroke-linecap="round"/>`).join("") +
    `<circle cx="24" cy="24" r="10" fill="#ffca28" ${O}/>`,
  wall:
    `<rect x="3" y="3" width="42" height="13" fill="#c0504d" ${O}/>` +
    `<path d="M3 9.5 H45 M14 3 V9.5 M28 3 V9.5 M40 3 V9.5 M8 9.5 V16 M21 9.5 V16 M34 9.5 V16" stroke="#7b2d2a" stroke-width="1.4"/>` +
    car(24, 33, 0.9, "#1e88e5"),
  line: `<rect x="20" y="0" width="8" height="48" fill="#222"/>` + car(24, 25, 1, "#1e88e5"),
  lineLeft: `<rect x="10" y="0" width="7" height="48" fill="#222"/>` + car(24, 25, 1, "#1e88e5"),
  lineRight: `<rect x="31" y="0" width="7" height="48" fill="#222"/>` + car(24, 25, 1, "#1e88e5"),

  // ---------- other ----------
  car: car(24, 24, 1.35),
  letter: (color = messageColors.Red) => letter(4, 12, color, 2.35),
  color: (color) => `<circle cx="24" cy="24" r="15" fill="${color}" ${O} stroke-width="2.2"/>`,
};

export const hasDrawing = (name) => Object.hasOwn(drawings, name);

// The inside of the drawing `name`. `color` is the colour of a message, for those that have one.
export function drawingOf(name, color) {
  const drawing = drawings[name];
  return typeof drawing === "function" ? drawing(messageColors[color]) : drawing;
}

export const drawingNames = Object.keys(drawings);
