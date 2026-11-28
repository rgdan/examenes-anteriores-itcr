import test from "node:test";
import assert from "node:assert/strict";
import { courseSubtitle, fitTitle } from "../scripts/generate-og.mjs";

test("social titles preserve long accented names within the image", () => {
  for (const title of [
    "Matemática",
    "Álgebra y cálculo diferencial e integral ".repeat(4).slice(0, 160).trim(),
    "Á".repeat(160),
    "W".repeat(160),
  ]) {
    const { fontSize, lines } = fitTitle(title);
    assert.ok(fontSize >= 40 && fontSize <= 82);
    assert.ok(lines.length * fontSize * 1.12 <= 280);
    assert.equal(lines.join("").replace(/\s/g, ""), title.replace(/\s/g, ""));
  }
  assert.equal(fitTitle("Física").fontSize, 82);
  assert.ok(fitTitle("Cálculo diferencial e integral").lines.length <= 2);
});

test("course subtitle omits an absent code", () => {
  assert.equal(
    courseSubtitle({ schoolName: "Matemática", code: "" }),
    "Matemática",
  );
  assert.equal(
    courseSubtitle({ schoolName: "Matemática", code: "MA1102" }),
    "Matemática · MA1102",
  );
});
