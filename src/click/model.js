// The scripts on the block area and the rules for changing them.
// No drawing here. Every function returns a new state.
//
// state: { rows: [{ id, x, y, blocks: [block] }], last: row id or null }
// block: { id, type, value, lanes }. Only repeats and forks have lanes, each a list of blocks.
// A row that begins with a cap is a script. Any other row is loose and does nothing.
// An end piece is always the last block of a row. A lane holds neither caps nor end pieces.
// Repeats and forks only go into a lane when `nesting` is allowed.

import {
  WIDTH, HEIGHT, ARM, blockTypes, blockOfStep, heightOfAll, isOfCar, needsCar as blockNeedsCar, newBlock, stepOf, topOf, usesLogo,
  widthOf, widthOfAll,
} from "./blocks.js";

const MARGIN = 16;
let counter = 0;
const newId = () => ++counter;
const withIds = (block) => ({
  id: newId(), ...block, ...(block.lanes && { lanes: block.lanes.map((lane) => lane.map(withIds)) }),
});

export const empty = () => ({ rows: [], last: null });
export const isCap = (block) => !!blockTypes[block.type].cap;
export const isEnd = (block) => !!blockTypes[block.type].end;
export const hasLanes = (block) => !!blockTypes[block.type].lanes;
const fitsInLane = (block) => !isCap(block) && !isEnd(block);
const isPlain = (block) => fitsInLane(block) && !hasLanes(block);
export const isScript = (row) => isCap(row.blocks[0]);
const hasEnd = (row) => isEnd(row.blocks.at(-1));
export const newRow = (type, x = 0, y = 0) => ({ id: newId(), x, y, blocks: [withIds(newBlock(type))] });

// All blocks of a list, also those in lanes.
const flat = (blocks) => blocks.flatMap((b) => [b, ...(b.lanes ?? []).flatMap(flat)]);
export const allBlocks = (row) => flat(row.blocks);

export const rowWidth = (row) => widthOfAll(row.blocks);
export const rowHeight = (row) => heightOfAll(row.blocks);

// How far every block is from the left end and the top of its row.
export function layout(row) {
  const places = [];
  const place = (blocks, x, y) => {
    for (const block of blocks) {
      places.push({ block, x, y });
      block.lanes?.forEach((lane, i) => place(lane, x + ARM, y + topOf(block, i)));
      x += widthOf(block);
    }
  };
  place(row.blocks, 0, 0);
  return places;
}

// A list of blocks is a whole row or one lane: { into, lane }, where `into` is
// the id of the block with that lane, or null for the row.
function findList(blocks, blockId, into = null, lane = 0) {
  const index = blocks.findIndex((b) => b.id === blockId);
  if (index >= 0) return { into, lane, list: blocks, index };
  for (const block of blocks) {
    for (const [i, inner] of (block.lanes ?? []).entries()) {
      const found = findList(inner, blockId, block.id, i);
      if (found) return found;
    }
  }
  return null;
}

// Returns the blocks of a row with one of its lists changed.
function changeList(blocks, { into, lane }, change) {
  if (into === null) return change(blocks);
  return blocks.map((block) => (!block.lanes ? block : {
    ...block,
    lanes: block.lanes.map((inner, i) => {
      if (block.id !== into) return changeList(inner, { into, lane }, change);
      return i === lane ? change(inner) : inner;
    }),
  }));
}

const overlaps = (a, b) =>
  a.y < b.y + rowHeight(b) &&
  b.y < a.y + rowHeight(a) &&
  a.x < b.x + rowWidth(b) + MARGIN &&
  b.x < a.x + rowWidth(a) + MARGIN;

const below = (row) => row.y + rowHeight(row) + MARGIN;

// Moves rows down until none covers another. The row `first` keeps its place.
function settle(state, first) {
  const order = [...state.rows].sort(
    (a, b) => (b.id === first) - (a.id === first) || a.y - b.y
  );
  const placed = [];
  for (const row of order) {
    let y = row.y;
    for (let hit; (hit = placed.find((other) => overlaps({ ...row, y }, other))); ) y = below(hit);
    placed.push({ ...row, y });
  }
  return { ...state, rows: state.rows.map((row) => placed.find((p) => p.id === row.id)) };
}

// Takes a block and everything to its right out of its row.
// From inside a lane it only takes blocks of that lane along.
export function lift(state, blockId) {
  const row = state.rows.find((r) => allBlocks(r).some((b) => b.id === blockId));
  const { list, index, ...where } = findList(row.blocks, blockId);
  if (where.into === null && index === 0) {
    return { state: { ...state, rows: state.rows.filter((r) => r !== row) }, row };
  }
  const rest = { ...row, blocks: changeList(row.blocks, where, (blocks) => blocks.slice(0, index)) };
  const { x, y } = layout(row).find((p) => p.block.id === blockId);
  return {
    state: { ...state, rows: state.rows.map((r) => (r === row ? rest : r)) },
    row: { id: newId(), x: row.x + x, y: row.y + y, blocks: list.slice(index) },
  };
}

// Where a block is aimed at that should go behind these blocks: a little over the last one.
const placeAfter = (blocks) =>
  widthOfAll(blocks) - (blocks.length && hasLanes(blocks.at(-1)) ? 0 : WIDTH / 4);

// All places in a row where the dragged row may go: { row, into, lane, index, x, y }.
function slotsOf(row, dragged, nesting) {
  const slots = [];
  const cap = isScript(dragged);
  const ends = hasEnd(dragged);
  const script = isScript(row);
  if (cap) {
    // A cap only fits in front of a loose row. Nothing fits in front of a cap.
    if (!script && !ends) slots.push({ index: 0, x: row.x - rowWidth(dragged) });
  } else {
    const last = row.blocks.length - (hasEnd(row) ? 1 : 0);
    if (!ends && !script) slots.push({ index: 0, x: row.x - rowWidth(dragged) });
    for (let index = ends ? row.blocks.length : 1; index <= last; index++) {
      slots.push({ index, x: row.x + placeAfter(row.blocks.slice(0, index)) });
    }
    // Dropped behind the end piece: goes in front of it.
    if (!ends && hasEnd(row) && last > 0) slots.push({ index: last, x: row.x + rowWidth(row) });
  }
  if (dragged.blocks.every(nesting ? fitsInLane : isPlain)) {
    for (const { block, x, y } of layout(row)) {
      for (const [lane, blocks] of (block.lanes ?? []).entries()) {
        for (let index = 0; index <= blocks.length; index++) {
          // The last place reaches as far as the right arm, to tell it from the place behind.
          const before = blocks.slice(0, index);
          const place = index && index === blocks.length ? widthOfAll(before) : placeAfter(before);
          slots.push({ into: block.id, lane, index, x: row.x + x + ARM + place, y: row.y + y + topOf(block, lane) });
        }
      }
    }
  }
  return slots.map((slot) => ({ row: row.id, into: null, lane: 0, y: row.y, ...slot }));
}

// Finds the place where a dragged row would snap in, or null.
export function findSlot(state, dragged, nesting = false) {
  let best = null;
  for (const row of state.rows) {
    for (const { x, y, ...slot } of slotsOf(row, dragged, nesting)) {
      const dx = Math.abs(dragged.x - x);
      const dy = Math.abs(dragged.y - y);
      if (dx > WIDTH * 0.75 || dy > HEIGHT * 0.7) continue;
      const distance = Math.hypot(dx, dy);
      if (!best || distance < best.distance) best = { ...slot, distance };
    }
  }
  return best;
}

function insert(state, dragged, { row: rowId, into = null, lane = 0, index }) {
  const put = (list) => [...list.slice(0, index), ...dragged.blocks, ...list.slice(index)];
  const rows = state.rows.map((row) => {
    if (row.id !== rowId) return row;
    const shift = into === null && index === 0 ? rowWidth(dragged) : 0;
    return { ...row, x: Math.max(MARGIN, row.x - shift), blocks: changeList(row.blocks, { into, lane }, put) };
  });
  return settle({ rows, last: rowId }, rowId);
}

// Puts a dragged row down: into a matching row, or on a free spot.
export function drop(state, dragged, nesting = false) {
  const slot = findSlot(state, dragged, nesting);
  if (slot) return insert(state, dragged, slot);
  const row = { ...dragged, x: Math.max(MARGIN, dragged.x), y: Math.max(MARGIN, dragged.y) };
  // The dropped row makes room for the others, not the other way round.
  let rows = state.rows;
  for (let hit; (hit = rows.find((other) => overlaps(row, other))); ) row.y = below(hit);
  return { rows: [...rows, row], last: row.id };
}

export const lastRow = (state) => state.rows.find((r) => r.id === state.last) || state.rows.at(-1);

// Click on a palette block: adds it without dragging.
// Returns the same state when a second end piece is clicked.
export function add(state, type) {
  const dragged = newRow(type);
  const [block] = dragged.blocks;
  const row = lastRow(state);
  if (row && !isCap(block)) {
    if (isEnd(block) && hasEnd(row)) return state;
    // New blocks go in front of the end piece, and empty lanes are filled first.
    const index = row.blocks.length - (hasEnd(row) ? 1 : 0);
    const before = row.blocks[index - 1];
    const lane = isPlain(block) ? before?.lanes?.findIndex((blocks) => !blocks.length) ?? -1 : -1;
    if (lane >= 0) return insert(state, dragged, { row: row.id, into: before.id, lane, index: 0 });
    return insert(state, dragged, { row: row.id, index });
  }
  if (row && !isScript(row)) return insert(state, dragged, { row: row.id, index: 0 });
  dragged.x = MARGIN;
  dragged.y = Math.max(MARGIN, ...state.rows.map(below));
  return { rows: [...state.rows, dragged], last: dragged.id };
}

// Chooses another picture, sound, time or number on a block.
export function setValue(state, blockId, value) {
  const set = (b) => ({
    ...b,
    ...(b.id === blockId && { value }),
    ...(b.lanes && { lanes: b.lanes.map((lane) => lane.map(set)) }),
  });
  return { ...state, rows: state.rows.map((row) => ({ ...row, blocks: row.blocks.map(set) })) };
}

export const needsCar = (row) => allBlocks(row).some(blockNeedsCar);

// The program format that the engines' translator understands. Loose rows are left out.
// There, "repeat forever" holds the steps that stand before the end piece here.
export function toProgram(state) {
  const scripts = state.rows.filter(isScript);
  return {
    car: scripts.some((row) => allBlocks(row).some(isOfCar)),
    drives: scripts.some(needsCar),
    // Driving is too big for a micro:bit V1, and it has no touch logo.
    needsV2: scripts.some((row) => needsCar(row) || allBlocks(row).some(usesLogo)),
    scripts: scripts.map((row) => {
      const [start, ...steps] = row.blocks.map(stepOf);
      if (!hasEnd(row)) return { start, steps };
      const [name] = steps.pop();
      return { start, steps: [[name, null, steps]] };
    }),
  };
}

export const save = (state) =>
  JSON.stringify({
    version: 1,
    rows: state.rows.map(({ x, y, blocks }) => ({ x, y, steps: blocks.map(stepOf) })),
  });

const validInLane = (block) =>
  !!block && fitsInLane(block) && (block.lanes ?? []).flat().every(validInLane);

// Returns an empty area when the text is missing, damaged or from another version.
export function load(text) {
  try {
    const saved = JSON.parse(text);
    if (saved?.version !== 1) return empty();
    const rows = saved.rows.map(({ x, y, steps }) => {
      const blocks = steps.map(blockOfStep);
      const valid =
        Number.isFinite(x) && Number.isFinite(y) && blocks.length > 0 &&
        blocks.every(
          (block, i) =>
            block && (i === 0 || !isCap(block)) && (i === blocks.length - 1 || !isEnd(block)) &&
            (block.lanes ?? []).flat().every(validInLane)
        );
      if (!valid) throw new Error("Unknown blocks");
      return { id: newId(), x, y, blocks: blocks.map(withIds) };
    });
    return { rows, last: rows.at(-1)?.id ?? null };
  } catch {
    return empty();
  }
}
