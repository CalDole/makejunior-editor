import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { blockTypes } from "../src/click/blocks.js";
import { drawingNames, drawingOf, hasDrawing, messageColors } from "../src/click/icons.js";

test("every block and choice has a picture that exists", () => {
  const used = Object.values(blockTypes).flatMap(({ icon, below, choices = [] }) => [
    icon, below, ...choices.flatMap((choice) => [choice.icon, choice.picture]),
  ]).filter(Boolean);
  const html = [...readFileSync(new URL("../click.html", import.meta.url), "utf8").matchAll(/data-icon="(\w+)"/g)].map(([, name]) => name);
  for (const name of [...used, ...html, "letter"]) assert.ok(hasDrawing(name), name);
  for (const type of Object.values(blockTypes)) assert.ok(type.icon || type.choices.every((choice) => choice.icon), type.name);
});

test("every picture is a drawing without words, and messages take their colour", () => {
  for (const name of drawingNames) {
    const drawing = drawingOf(name, "Red");
    assert.ok(drawing.startsWith("<") && !drawing.includes("<text"), name);
    assert.ok(!/NaN|undefined/.test(drawing), name);
  }
  assert.ok(drawingOf("messageGet", "Blue").includes(messageColors.Blue));
  assert.ok(drawingOf("color", "Yellow").includes(messageColors.Yellow));
});
