import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { ImageResponse } from "next/og.js";
import { courseSubtitle, fitTitle, preview } from "../scripts/generate-og.mjs";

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

test("site and subject layouts render accented titles with the local fonts", async () => {
  const fonts = await Promise.all(
    [400, 700].map(async (weight) => ({
      name: "Archivo",
      data: await readFile(
        new URL(`../assets/fonts/archivo-latin-${weight}-normal.woff`, import.meta.url),
      ),
      weight,
      style: "normal",
    })),
  );
  const images = [];
  for (const type of ["site", "school", "course"]) {
    const image = new ImageResponse(
      preview(
        type === "site" ? "Exámenes anteriores" : "Cálculo diferencial e integral",
        "Matemática · MA1102",
        type,
      ),
      { width: 1200, height: 630, fonts },
    );
    const png = Buffer.from(await image.arrayBuffer());
    assert.equal(png.subarray(1, 4).toString(), "PNG");
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    images.push(png);
  }
  assert.notDeepEqual(images[0], images[2]);
});
