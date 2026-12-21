import test from "node:test";
import assert from "node:assert/strict";
import * as model from "../src/click/model.js";
import { WIDTH, HEIGHT, BAR, blockTypes, newBlock, stepOf } from "../src/click/blocks.js";
import { fromHash, pageFor, toLink } from "../src/click/link.js";
import { toProject } from "../src/translate.js";

const types = Object.keys(blockTypes);
const build = (...list) => list.reduce(model.add, model.empty());
const name = (b) => (b.lanes ? `${b.type}(${b.lanes.map((lane) => lane.map(name).join(" ")).join(" | ")})` : b.type);
const names = (state) => state.rows.map((r) => r.blocks.map(name).join(" "));
const countOf = (state) => state.rows.flatMap(model.allBlocks).length;
const at = (type, x, y) => model.newRow(type, x, y);

function check(state, count) {
  const ids = state.rows.flatMap((r) => model.allBlocks(r).map((b) => b.id));
  assert.equal(new Set(ids).size, ids.length, "every block once");
  assert.equal(ids.length, count, "no block lost");
  for (const row of state.rows) {
    assert.ok(row.blocks.length > 0 && row.x >= 0 && row.y >= 0);
    assert.ok(row.blocks.slice(1).every((b) => !model.isCap(b)), "caps only in front");
    assert.ok(row.blocks.slice(0, -1).every((b) => !model.isEnd(b)), "end piece only at the end");
    for (const b of model.allBlocks(row).flatMap((r) => r.lanes ?? []).flat()) {
      assert.ok(!model.isCap(b) && !model.isEnd(b), "neither caps nor end pieces in a lane");
    }
    for (const other of state.rows) {
      if (other === row) continue;
      const apart =
        row.y + model.rowHeight(row) <= other.y || other.y + model.rowHeight(other) <= row.y ||
        row.x + model.rowWidth(row) <= other.x || other.x + model.rowWidth(other) <= row.x;
      assert.ok(apart, "rows do not cover each other");
    }
  }
}

test("click builds 'press A, see a heart'", () => {
  const state = build("button", "picture");
  assert.deepEqual(names(state), ["button picture"]);
  assert.match(toProject(model.toProgram(state))["main.ts"], /jr\.onButton\(JrButton\.A, function \(\) \{\n\s+jr\.showPicture\(JrPicture\.Heart\)\n\}\)/);
});

test("a clicked cap goes in front of a loose row, otherwise starts a new one", () => {
  assert.deepEqual(names(build("picture", "button")), ["button picture"]);
  assert.deepEqual(names(build("button", "picture", "start", "wait")), ["button picture", "start wait"]);
});

test("insert between two blocks, never in front of a cap", () => {
  const state = build("button", "picture");
  const { x, y } = state.rows[0];
  assert.deepEqual(names(model.drop(state, at("wait", x + WIDTH, y))), ["button wait picture"]);
  assert.equal(model.findSlot(state, at("wait", x - WIDTH, y)), null);
  assert.equal(model.findSlot(state, at("start", x + WIDTH, y)), null);
});

test("moving a block takes everything to its right along", () => {
  const state = build("button", "picture", "sound", "wait");
  const { state: rest, row } = model.lift(state, state.rows[0].blocks[2].id);
  assert.deepEqual(names(rest), ["button picture"]);
  assert.deepEqual(row.blocks.map((b) => b.type), ["sound", "wait"]);
});

test("damaged storage gives an empty area", () => {
  const bad = [null, "", "{", "[]", '{"version":2,"rows":[]}', '{"version":1}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[]}]}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[["wait",10],["onStart"]]}]}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[["format","C"]]}]}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[["repeatForever"],["clear"]]}]}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[["repeat",4]]}]}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[["clear",[]]]}]}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[["fork","Dark",[]]]}]}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[["fork","Dark",[],null]]}]}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[["repeat",4,[],[]]]}]}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[["repeat",4,[["fork","Dark",[],[["onStart"]]]]]]}]}',
    '{"version":1,"rows":[{"x":0,"y":0,"steps":[["repeat",4,[["repeat",4,[["format","C"]]]]]]}]}'];
  for (const text of bad) assert.deepEqual(model.load(text), model.empty(), String(text));
});

test("click fills an empty repeat first, then goes on behind it", () => {
  assert.deepEqual(names(build("start", "repeat", "picture", "wait")), ["start repeat(picture) wait"]);
  assert.deepEqual(names(build("start", "repeat", "repeat")), ["start repeat() repeat()"]);
});

test("an end piece stays last, and a script has only one", () => {
  const state = build("start", "forever", "picture", "wait");
  assert.deepEqual(names(state), ["start picture wait forever"]);
  assert.equal(model.add(state, "forever"), state);
  const { x, y } = state.rows[0];
  assert.equal(model.findSlot(state, at("sound", x + 4 * WIDTH, y))?.index, 3);
  assert.equal(model.findSlot(build("start", "picture"), at("forever", x + WIDTH, y))?.index, 2);
  assert.equal(model.findSlot(build("start", "repeat"), at("forever", x + WIDTH, y)), null);
});

test("blocks go into a repeat and out again, a repeat goes into a repeat only with nesting", () => {
  let state = build("start", "repeat");
  const { x, y } = state.rows[0];
  const inside = x + 2 * WIDTH;
  state = model.drop(state, at("picture", inside, y));
  state = model.drop(state, at("wait", inside + WIDTH, y));
  state = model.drop(state, at("clear", inside, y));
  assert.deepEqual(names(state), ["start repeat(clear picture wait)"]);
  assert.equal(model.findSlot(state, at("repeat", inside + WIDTH, y)), null);
  assert.deepEqual(names(model.drop(state, at("repeat", inside + WIDTH, y), true)), ["start repeat(clear repeat() picture wait)"]);
  const behind = model.drop(state, at("sound", x + model.rowWidth(state.rows[0]), y));
  assert.deepEqual(names(behind), ["start repeat(clear picture wait) sound"]);
  const { state: rest, row } = model.lift(behind, behind.rows[0].blocks[1].lanes[0][1].id);
  assert.deepEqual(names(rest), ["start repeat(clear) sound"]);
  assert.deepEqual(row.blocks.map(name), ["picture", "wait"]);
  assert.equal(row.x, inside + WIDTH);
});

test("loops are translated", () => {
  const state = build("button", "repeat", "picture", "wait", "forever");
  assert.deepEqual(model.toProgram(state).scripts[0].steps, [
    ["repeatForever", null, [["repeat", 4, [["showPicture", "Heart"]]], ["wait", 10]]],
  ]);
  const code = toProject(model.toProgram(state))["main.ts"].replace(/\s+/g, " ");
  assert.ok(code.includes("jr.repeatForever(function () { jr.repeat(4, function () { jr.showPicture(JrPicture.Heart) }) jr.wait(10) })"), code);
});

test("a program survives the way through a link, damaged links do not", () => {
  const state = build("tilt", "repeat", "picture", "wait", "sound", "forever", "hold", "clear");
  const link = new URL(toLink(state, "https://example.org/click.html"));
  assert.equal(model.save(fromHash(link.hash)), model.save(state));
  assert.match(link.hash, /^#p=[\w-]+$/);
  const far = { ...state, rows: state.rows.map((r) => ({ ...r, x: 1e300 })) };
  const bad = ["", "#p=", "#p=%%%", link.hash.slice(0, -9), "#p=" + btoa("[]"), "#p=" + "A".repeat(60_000),
    new URL(toLink(far, "https://example.org/")).hash, new URL(toLink(model.empty(), "https://example.org/")).hash];
  for (const hash of bad) assert.equal(fromHash(hash), null, hash.slice(0, 40));
  assert.match(pageFor({ hostname: "localhost" }), /^https:\/\/caldole/);
  assert.equal(pageFor({ hostname: "a.b", origin: "https://a.b", pathname: "/c.html" }), "https://a.b/c.html");
});

test("sensors are translated, and repeat until holds no other repeat", () => {
  const state = build("start", "repeatUntil", "picture", "waitUntil");
  assert.deepEqual(names(state), ["start repeatUntil(picture) waitUntil"]);
  const code = toProject(model.toProgram(state))["main.ts"].replace(/\s+/g, " ");
  assert.ok(code.includes("jr.repeatUntil(jr.sensor(JrSensor.Shaken), function () { jr.showPicture(JrPicture.Heart) }) jr.waitUntil(jr.sensor(JrSensor.Shaken))"), code);
  const { x, y } = state.rows[0];
  assert.equal(model.findSlot(state, at("repeat", x + 3 * WIDTH, y))?.into ?? null, null);
});

test("click fills both lanes of a fork, then goes on behind it", () => {
  const state = build("start", "fork", "picture", "sound", "wait", "forever");
  assert.deepEqual(names(state), ["start fork(picture | sound) wait forever"]);
  const code = toProject(model.toProgram(state))["main.ts"].replace(/\s+/g, " ");
  assert.ok(code.includes("jr.fork(jr.sensor(JrSensor.Dark), function () { jr.showPicture(JrPicture.Heart) }) jr.forkOther(function () { jr.playSound(JrSound.Bell) }) jr.wait(10)"), code);
  assert.deepEqual(names(build("start", "fork", "repeat")), ["start fork( | ) repeat()"], "a click never nests");
});

test("the lanes of a fork lie below each other, and nested blocks make them higher", () => {
  let state = build("start", "fork", "button");
  const { x, y } = state.rows[0];
  const lane = x + 2 * WIDTH;
  const step = HEIGHT + BAR;
  state = model.drop(state, at("picture", lane, y));
  state = model.drop(state, at("clear", lane, y + step));
  assert.deepEqual(names(state), ["start fork(picture | clear)", "button"]);
  const low = model.drop(state, at("repeat", lane + WIDTH, y), true);
  assert.deepEqual(names(low), ["start fork(picture repeat() | clear)", "button"]);
  assert.equal(model.rowHeight(low.rows[0]), 2 * step + BAR);
  assert.ok(low.rows[1].y >= low.rows[0].y + model.rowHeight(low.rows[0]), "the row below makes room");
  const deep = model.drop(low, at("sound", lane + 2 * WIDTH, y));
  assert.deepEqual(names(deep)[0], "start fork(picture repeat(sound) | clear)", "also without nesting");
  const { state: rest, row } = model.lift(deep, deep.rows[0].blocks[1].lanes[1][0].id);
  assert.deepEqual([row.x, row.y], [lane, y + step + BAR]);
  assert.deepEqual(names(rest)[0], "start fork(picture repeat(sound) | )");
  assert.deepEqual(model.toProgram(model.load(model.save(deep))), model.toProgram(deep));
});

test("endlessly nested links are refused without a crash", () => {
  for (const depth of [200, 1500, 2400]) {
    const steps = '["repeat",4,['.repeat(depth) + "]]".repeat(depth);
    assert.equal(fromHash("#p=" + btoa(`{"version":1,"rows":[{"x":0,"y":0,"steps":[${steps}]}]}`)), null, String(depth));
  }
});

test("only programs with car blocks use the car extension and need a V2", () => {
  const files = (state, model_) => toProject({ ...model.toProgram(state), model: model_ });
  const plain = files(build("start", "picture"), "elecfreaksCuteBot");
  assert.ok(!/jrCar/.test(plain["main.ts"]) && !/car|disables/.test(plain["pxt.json"]));
  const inLane = build("start", "repeat", "forward");
  assert.deepEqual(names(inLane), ["start repeat(forward)"]);
  assert.match(files(inLane, "yahboomTinyBit")["main.ts"], /^jrCar\.start\(robot\.yahboomTinyBit\)\n/);
  assert.match(files(inLane, "")["main.ts"], /^jr\.onStart/);
  assert.deepEqual(JSON.parse(files(inLane, "")["pxt.json"]).disablesVariants, ["mbdal"]);
  assert.equal(model.toProgram(build("forward")).car, false, "loose blocks do not count");
});

test("sensors of the car make a car program", () => {
  const before = build("start", "waitUntil", "picture");
  assert.equal(model.toProgram(before).car, false);
  const state = model.setValue(before, before.rows[0].blocks[1].id, "LineLeft");
  assert.equal(model.toProgram(state).car, true);
  assert.ok(toProject(model.toProgram(state))["main.ts"].includes("jr.waitUntil(jrCar.sensor(JrCarSensor.LineLeft))"));
});

test("a remote control needs neither a car nor a V2", () => {
  const files = (state) => toProject({ ...model.toProgram(state), model: "yahboomTinyBit" });
  const remote = files(build("button", "sendMessage", "message", "picture"));
  assert.match(remote["main.ts"], /^jr\.onButton/);
  assert.match(remote["main.ts"], /jrCar\.sendMessage\(JrCarColor\.Red\)[^]*jrCar\.onMessage\(JrCarColor\.Red, function/);
  assert.match(remote["pxt.json"], /makejunior-car/);
  assert.equal(JSON.parse(remote["pxt.json"]).disablesVariants, undefined);
  const receiver = files(build("message", "forward"));
  assert.match(receiver["main.ts"], /^jrCar\.start/);
  assert.ok(JSON.parse(receiver["pxt.json"]).disablesVariants);
});

test("the touch logo needs a V2, but no car", () => {
  const press = model.setValue(build("button", "picture"), build("button").rows[0].id, "A");
  const withLogo = (type, value, ...more) => {
    const state = build(...more);
    const block = state.rows.flatMap(model.allBlocks).find((b) => b.type === type);
    return toProject({ ...model.toProgram(model.setValue(state, block.id, value)), model: "" });
  };
  assert.equal(model.toProgram(press).needsV2, false);
  for (const files of [
    withLogo("button", "Logo", "button", "picture"),
    withLogo("hold", "Logo", "hold", "picture"),
    withLogo("waitUntil", "ButtonLogo", "start", "waitUntil"),
  ]) {
    assert.match(files["main.ts"], /JrButton\.Logo|JrSensor\.ButtonLogo/);
    assert.doesNotMatch(files["pxt.json"], /makejunior-car/);
    assert.ok(JSON.parse(files["pxt.json"]).disablesVariants);
  }
});

test("every choice can be set, saved, loaded and translated", () => {
  for (const [type, { choices = [], cap }] of Object.entries(blockTypes)) {
    for (const { value } of choices) {
      if (cap) {
        const before = build(type, "picture");
        const state = model.setValue(before, before.rows[0].blocks[0].id, value);
        assert.deepEqual(model.toProgram(state).scripts[0].start, stepOf({ type, value }));
        assert.deepEqual(model.toProgram(model.load(model.save(state))), model.toProgram(state));
        assert.ok(toProject(model.toProgram(state))["main.ts"].includes(`.${value}, function`));
        continue;
      }
      const before = build("start", type);
      const state = model.setValue(before, before.rows[0].blocks[1].id, value);
      assert.deepEqual(model.toProgram(state).scripts[0].steps, [stepOf({ ...newBlock(type), value })]);
      assert.deepEqual(model.toProgram(model.load(model.save(state))), model.toProgram(state));
      assert.ok(toProject(model.toProgram(state))["main.ts"].includes(String(value)));
    }
  }
});

test("5000 random moves keep every rule", () => {
  let seed = 7;
  const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
  let state = model.empty();
  let count = 0;
  let deepest = 0;
  const depthOf = (b) => (b.lanes ? 1 + Math.max(0, ...b.lanes.flat().map(depthOf)) : 0);
  for (let i = 0; i < 5000; i++) {
    const nesting = i > 1500;
    // Repeats and forks more often, so that some are nested deeply.
    const pool = nesting && random(3) === 0 ? types.filter((type) => blockTypes[type].lanes) : types;
    const all = state.rows.flatMap(model.allBlocks);
    const move = random(10);
    if (all.length) {
      const { id, type } = all[random(all.length)];
      const { choices } = blockTypes[type];
      if (choices) state = model.setValue(state, id, choices[random(choices.length)].value);
    }
    if (move < 2 && count < 40) {
      const before = state;
      state = model.add(state, pool[random(pool.length)]);
      if (state !== before) count++;
    } else if (move < 5 && count < 40) {
      state = model.drop(state, at(pool[random(pool.length)], random(1200) - 50, random(900) - 50), nesting);
      count++;
    } else if (all.length) {
      const lifted = model.lift(state, all[random(all.length)].id);
      if (move === 9) {
        state = lifted.state;
        count -= model.allBlocks(lifted.row).length;
      } else {
        state = model.drop(lifted.state, { ...lifted.row, x: random(1200) - 50, y: random(900) - 50 }, nesting);
      }
    }
    deepest = Math.max(deepest, ...state.rows.flatMap((r) => r.blocks.map(depthOf)));
    check(state, count);
    const again = model.load(model.save(state));
    assert.equal(model.save(again), model.save(state));
  }
  assert.ok(deepest >= 3, `nested ${deepest} deep`);
});
