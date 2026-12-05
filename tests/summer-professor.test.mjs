import assert from "node:assert/strict";
import test from "node:test";
import { buildCourse } from "../src/lib/domain.mjs";

test("non-coordinated summer exams keep unknown and named professors separate", () => {
  const exam = {
    school: "matematica",
    subject: "curso",
    professor: null,
    year: "2025",
    semester: "V",
    parcial: "P1",
    kind: "enunciado",
    variant: "regular",
    variation: null,
    path: "exams/matematica/curso/verano/P1_V_2025_E.pdf",
  };
  const payload = {
    schoolMetadata: {},
    subjectMetadata: { "matematica/curso": { isCoordinated: false } },
    items: [
      exam,
      {
        ...exam,
        professor: "ana_perez",
        path: "exams/matematica/curso/verano/ana_perez/P1_V_2025_E.pdf",
      },
    ],
  };
  const { exams } = buildCourse(payload, "matematica", "curso");
  assert.deepEqual(
    exams.map(({ professor, professorSlug }) => [professor, professorSlug]),
    [
      ["Ana Perez", "ana_perez"],
      [null, null],
    ],
  );
  assert.equal(exams[1].statement, exam.path);
  assert.notEqual(exams[0].id, exams[1].id);
});
