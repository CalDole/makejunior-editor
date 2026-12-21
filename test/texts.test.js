import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { blockTypes, labelOf, newBlock } from "../src/click/blocks.js";
import { languages, pickLanguage, setLanguage, t, tables } from "../src/click/texts.js";

const keys = Object.keys(tables.de);
const read = (name) => readFileSync(new URL("../" + name, import.meta.url), "utf8");

test("every language has every text, with the same places for parts", () => {
  assert.deepEqual(languages.map(([code]) => code).sort(), Object.keys(tables).sort());
  const holes = (text) => text.split("{}").length;
  for (const [code] of languages.filter(([code]) => code !== "en")) {
    assert.deepEqual(Object.keys(tables[code]), keys, code);
    for (const key of keys) assert.equal(holes(tables[code][key]), holes(key), `${code}: ${key}`);
  }
});

test("every text of the page can be translated", () => {
  const isValue = (label) => /^[\d.]+$|^[AB]$/.test(label);
  const used = Object.values(blockTypes).flatMap(({ label, choices = [] }) => [label, ...choices.map((c) => c.label)]);
  const html = [...read("click.html").matchAll(/aria-label="([^"]+)"/g)].map(([, text]) => text);
  for (const text of [...used, ...html]) assert.ok(isValue(text) || keys.includes(text), text);
  const code = read("src/click/main.js") + read("src/click/cars.js") + read("click.html") + read("src/click/blocks.js");
  for (const key of keys) assert.ok(code.includes(`"${key}"`), `not used: ${key}`);
});

test("a block is named in the chosen language", () => {
  const held = { ...newBlock("waitUntil"), value: "ButtonB" };
  assert.equal(labelOf(held), "Wait until: Button B held");
  setLanguage("de");
  assert.equal(labelOf(held), "Warten bis: Knopf B gedrückt");
  setLanguage("fr");
  assert.equal(labelOf(newBlock("repeat")), "Répéter : 4");
  setLanguage("en");
  assert.equal(t("Program {}, empty", 3), "Program 3, empty");
});

test("the browser's languages decide, English is the fallback", () => {
  assert.equal(pickLanguage(["de-AT", "en"]), "de");
  assert.equal(pickLanguage(["nl", "zh-TW"]), "zh");
  assert.equal(pickLanguage(["nl", "constructor"]), "en");
  assert.equal(pickLanguage([]), "en");
});
