import assert from "node:assert/strict";
import test from "node:test";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { buildCourse } from "../src/lib/domain.mjs";

function archive() {
  const metadata = (code, isDefunct) => ({
    properSpelling: code,
    courseCode: code,
    creditAmount: 4,
    isCoordinated: true,
    isDefunct,
  });
  return {
    schoolMetadata: {},
    subjectMetadata: {
      "mate/anterior": { ...metadata("MA2405", true), successorCourseCode: "ma1103" },
      "mate/vigente": metadata("MA1103", false),
    },
    items: ["anterior", "vigente"].map(subject => ({
      school: "mate", subject, professor: null, year: "2025",
      semester: "IS", parcial: "P1", kind: "enunciado", variant: "regular",
      variation: null, path: `exams/mate/${subject}/P1_IS_2025_E.pdf`,
    })),
  };
}

test("discontinued courses link to the current course by code without losing exams", () => {
  const data = archive();
  const course = buildCourse(data, "mate", "anterior");
  assert.deepEqual(course.successor, { school: "mate", slug: "vigente", name: "MA1103", code: "MA1103" });
  assert.equal(course.exams.length, 1);
  assert.equal(buildCourse(data, "mate", "vigente").successor, null);
  delete data.subjectMetadata["mate/anterior"].successorCourseCode;
  assert.equal(buildCourse(data, "mate", "anterior").successor, null);
});

for (const invalid of ["missing", "retired", "self", "ambiguous", "active-source"]) {
  test(`rejects a ${invalid} successor relationship`, () => {
    const data = archive();
    if (invalid === "missing") data.items.pop();
    if (invalid === "retired") data.subjectMetadata["mate/vigente"].isDefunct = true;
    if (invalid === "self") data.subjectMetadata["mate/anterior"].successorCourseCode = "MA2405";
    if (invalid === "active-source") data.subjectMetadata["mate/anterior"].isDefunct = false;
    if (invalid === "ambiguous") {
      data.subjectMetadata["mate/duplicado"] = { ...data.subjectMetadata["mate/vigente"] };
      data.items.push({ ...data.items[1], subject: "duplicado" });
    }
    assert.throws(() => buildCourse(data, "mate", "anterior"), /Invalid successorCourseCode/);
  });
}

test("index generation normalizes optional successor codes and rejects invalid metadata", () => {
  const root = mkdtempSync(path.join(tmpdir(), "exam-successor-"));
  try {
    mkdirSync(path.join(root, "scripts"));
    copyFileSync(new URL("../scripts/generate-index.js", import.meta.url), path.join(root, "scripts/generate-index.js"));
    const directory = path.join(root, "exams/mate/anterior");
    mkdirSync(directory, { recursive: true });
    writeFileSync(path.join(directory, "P1_IS_2025_E.pdf"), "pdf");
    for (const [code, isDefunct, valid] of [
      [undefined, true, true], [" ma1103 ", true, true],
      [123, true, false], ["", true, false], ["../MA1103", true, false], ["MA1103", false, false],
    ]) {
      writeFileSync(path.join(directory, "metadata.json"), JSON.stringify({
        ...archive().subjectMetadata["mate/anterior"], successorCourseCode: code, isDefunct,
      }));
      const result = spawnSync(process.execPath, [path.join(root, "scripts/generate-index.js")], { encoding: "utf8" });
      if (!valid) {
        assert.notEqual(result.status, 0);
        assert.match(result.stderr, /successorCourseCode/);
      } else {
        assert.equal(result.status, 0, result.stderr);
        const output = JSON.parse(readFileSync(path.join(root, ".generated/index.json"), "utf8"));
        assert.equal(output.subjectMetadata["mate/anterior"].successorCourseCode, code === undefined ? undefined : "MA1103");
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
