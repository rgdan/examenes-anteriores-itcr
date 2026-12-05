import assert from "node:assert/strict";
import test from "node:test";
import { buildCatalog, buildCourse, foldText } from "../src/lib/domain.mjs";

const item = (overrides = {}) => ({
  school: "mate",
  subject: "calculo",
  professor: null,
  year: "2025",
  semester: "IS",
  parcial: "P1",
  kind: "enunciado",
  variant: "regular",
  variation: null,
  path: "exams/mate/calculo/P1_IS_2025_E.pdf",
  ...overrides,
});
const payload = (items, isCoordinated = true) => ({
  items,
  schoolMetadata: {
    mate: { properSpelling: "Matemática", informationBlurb: "Aviso" },
  },
  subjectMetadata: {
    "mate/calculo": {
      properSpelling: "Cálculo",
      courseCode: "MA1",
      creditAmount: 4,
      isCoordinated,
      isDefunct: false,
    },
  },
});

test("pairs documents and sorts partials, variants, semesters and years", () => {
  const data = payload([
    item({ parcial: "P10", path: "ten" }),
    item({ parcial: "P2", path: "two" }),
    item({ kind: "solution", path: "solution" }),
    item(),
    item({ parcial: "RP", path: "rp" }),
    item({ variant: "extraordinario", path: "extra" }),
    item({ variant: "regular", variation: "V2", path: "variation" }),
    item({ parcial: "S", variant: "suficiencia", path: "suf" }),
    item({ semester: "IIS", path: "second" }),
    item({ year: "2024", path: "old" }),
  ]);
  const course = buildCourse(data, "mate", "calculo");
  assert.deepEqual(
    course.exams.map((exam) => exam.statement),
    [
      "exams/mate/calculo/P1_IS_2025_E.pdf",
      "variation",
      "two",
      "ten",
      "rp",
      "extra",
      "suf",
      "second",
      "old",
    ],
  );
  assert.equal(course.exams[0].solution, "solution");
  assert.equal(new Set(course.exams.map((exam) => exam.id)).size, 9);
  assert.equal(course.examCount, 9);
  assert.equal(buildCourse(data, "mate", "missing"), null);
  assert.equal(foldText("CÁLCULO"), "calculo");
});

test("keeps coordinated and unknown summer professor identities separate", () => {
  const data = payload([
    item(),
    item({ semester: "V", path: "unknown" }),
    item({ semester: "V", professor: "ana_perez", path: "ana" }),
  ]);
  const exams = buildCourse(data, "mate", "calculo").exams;
  assert.deepEqual(
    exams.map((exam) => exam.professorSlug),
    ["__catedra__", "ana_perez", "__verano_unknown__"],
  );
  assert.equal(exams[1].professor, "Ana Perez");
  assert.deepEqual(JSON.parse(exams[2].id).slice(0, 3), [
    "mate",
    "calculo",
    "__verano_unknown__",
  ]);
  const uncoordinated = buildCourse(
    payload([item({ semester: "V" })], false),
    "mate",
    "calculo",
  );
  assert.equal(uncoordinated.exams[0].professorSlug, null);
  assert.equal(JSON.parse(uncoordinated.exams[0].id)[2], null);
});

test("exam identities keep variations, professors, semesters and courses separate", () => {
  const data = payload([
    item(),
    item({ kind: "solution", path: "solution" }),
    item({ variation: "V2", path: "variation" }),
    item({ semester: "V", professor: "ana_perez", path: "ana" }),
    item({ semester: "V", professor: "luis_rojas", path: "luis" }),
    item({ subject: "algebra", path: "algebra" }),
    item({ school: "otra", path: "otra" }),
  ]);
  const exams = buildCourse(data, "mate", "calculo").exams;
  assert.equal(exams.length, 4);
  const ids = exams.map((exam) => exam.id);
  assert.deepEqual(
    buildCourse(
      { ...data, items: [...data.items].reverse() },
      "mate",
      "calculo",
    ).exams.map((exam) => exam.id),
    ids,
  );
  assert.equal(
    new Set([
      ...ids,
      buildCourse(data, "mate", "algebra").exams[0].id,
      buildCourse(data, "otra", "calculo").exams[0].id,
    ]).size,
    6,
  );
  assert.equal(exams[0].solution, "solution");
});

test("duplicate exam documents fail instead of silently hiding a PDF", () => {
  assert.throws(
    () => buildCatalog(payload([item(), item({ path: "duplicate" })])),
    /Duplicate exam document/,
  );
  assert.throws(
    () =>
      buildCourse(
        payload([
          item({ kind: "solution" }),
          item({ kind: "solution", path: "duplicate" }),
        ]),
        "mate",
        "calculo",
      ),
    /Duplicate exam document/,
  );
});

test("asset preparation copies only indexed PDFs", async () => {
  const {
    mkdtempSync,
    mkdirSync,
    copyFileSync,
    writeFileSync,
    existsSync,
    rmSync,
  } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const path = await import("node:path");
  const { spawnSync } = await import("node:child_process");
  const root = mkdtempSync(path.join(tmpdir(), "exam-assets-"));
  try {
    mkdirSync(path.join(root, "scripts"));
    mkdirSync(path.join(root, "assets/fonts"), { recursive: true });
    writeFileSync(path.join(root, "assets/fonts/OFL.txt"), "font license");
    mkdirSync(path.join(root, "exams/mate/calculo"), { recursive: true });
    for (const script of ["generate-index.js", "prepare-assets.mjs"])
      copyFileSync(
        new URL(`../scripts/${script}`, import.meta.url),
        path.join(root, "scripts", script),
      );
    writeFileSync(path.join(root, "assets/favicon-neo.svg"), "icon");
    writeFileSync(
      path.join(root, "exams/mate/calculo/P1_IS_2025_E.pdf"),
      "pdf",
    );
    writeFileSync(path.join(root, "exams/mate/calculo/notes.txt"), "private");
    const result = spawnSync(
      process.execPath,
      [path.join(root, "scripts/prepare-assets.mjs")],
      { encoding: "utf8" },
    );
    assert.equal(result.status, 0, result.stderr);
    assert.ok(
      existsSync(path.join(root, "public/exams/mate/calculo/P1_IS_2025_E.pdf")),
    );
    assert.ok(existsSync(path.join(root, "public/favicon-neo.svg")));
    assert.ok(existsSync(path.join(root, "public/fonts/OFL.txt")));
    assert.equal(
      existsSync(path.join(root, "public/exams/mate/calculo/notes.txt")),
      false,
    );
    assert.equal(existsSync(path.join(root, "public/index.json")), false);
    assert.equal(existsSync(path.join(root, "public/.generated")), false);
    assert.equal(existsSync(path.join(root, "index.json")), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
