import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import test from "node:test";

function generateIndex(files, check) {
  const root = mkdtempSync(path.join(tmpdir(), "exam-filenames-"));
  try {
    mkdirSync(path.join(root, "scripts"));
    copyFileSync(new URL("../scripts/generate-index.js", import.meta.url), path.join(root, "scripts/generate-index.js"));
    for (const file of files) {
      const target = path.join(root, "exams/matematica/curso", file);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, "");
    }
    const result = spawnSync(process.execPath, [path.join(root, "scripts/generate-index.js")], { encoding: "utf8" });
    check(result, root);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

test("positive partial numbers preserve semesters, kinds, variants and summer paths", () => {
  const files = [
    "P1_IS_2025_E.pdf", "P1_IS_2025_S.pdf", "P2_IIS_2025_E_E_V2.pdf",
    "P3_IS_2025_E.pdf", "P10_IS_2025_E.pdf", "P99_IS_2025_E.pdf",
    "RP_IS_2025_E.pdf", "S_IIS_2025_S_V2.pdf",
    "verano/P1_V_2025_E.pdf", "verano/ana_perez/P2_V_2025_S.pdf"
  ];
  generateIndex(files, (result, root) => {
    assert.equal(result.status, 0, result.stderr);
    const { items } = JSON.parse(readFileSync(path.join(root, ".generated/index.json"), "utf8"));
    assert.equal(items.length, files.length);
    assert.ok(items.some((item) => item.parcial === "P10"));
    assert.ok(items.some((item) => item.variant === "extraordinario" && item.variation === "V2"));
    assert.ok(items.some((item) => item.semester === "V" && item.professor === "ana_perez"));
  });
});

test("regular exams precede extraordinary exams, including replacement exams", () => {
  generateIndex([
    "P1_IS_2025_E.pdf",
    "P1_IS_2025_E_E.pdf",
    "RP_IS_2025_S.pdf",
    "RP_IS_2025_E_E.pdf",
  ], (result, root) => {
    assert.equal(result.status, 0, result.stderr);
    const { items } = JSON.parse(readFileSync(path.join(root, ".generated/index.json"), "utf8"));
    for (const parcial of ["P1", "RP"]) {
      assert.deepEqual(
        items.filter((item) => item.parcial === parcial).map((item) => item.variant),
        ["regular", "extraordinario"],
        parcial,
      );
    }
  });
});

for (const file of [
  "P0_IS_2025_E.pdf", "P00_IS_2025_S.pdf", "P01_IS_2025_E.pdf",
  "P001_IIS_2025_E_E_V2.pdf", "P010_IS_2025_E.pdf", "p01_is_2025_e.pdf",
  "verano/P01_V_2025_E.pdf", "verano/ana_perez/P0_V_2025_S.pdf"
]) {
  test(`rejects ${file}`, () => {
    generateIndex([file], (result) => {
      assert.notEqual(result.status, 0);
      assert.match(result.stderr, /Partial numbers must be positive integers without leading zeros/);
    });
  });
}
