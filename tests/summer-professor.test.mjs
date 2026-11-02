import assert from "node:assert/strict";
import test from "node:test";
import { groupedIndex } from "../js/grouping.js";
import { professorLabel } from "../js/utils.js";

test("non-coordinated summer exams without a professor can be sorted and labeled", () => {
  const exam = {
    school: "matematica", subject: "curso", professor: null,
    year: "2025", semester: "V", parcial: "P1", kind: "enunciado",
    variant: "regular", variation: null
  };
  const metadata = new Map([["matematica/curso", { isCoordinated: false }]]);
  const course = groupedIndex([exam, { ...exam, professor: "ana_perez" }], metadata)
    .get("matematica").get("curso");
  const professors = [...course.professors.keys()].sort((a, b) =>
    professorLabel(a).localeCompare(professorLabel(b), "es")
  );

  assert.deepEqual(professors.map(professorLabel), ["Ana Perez", "Verano (profesor desconocido)"]);
  assert.equal(course.professors.get(null).get("2025").get("V").get("NORMAL_P1").docs.enunciado, exam);
});
