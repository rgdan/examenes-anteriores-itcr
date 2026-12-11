import type { Course, ExamGroup } from "../lib/catalog";
import { examLabel, partialLabel, labels } from "../lib/labels";
import { ExamFilter } from "./exam-filter";
import { PdfLink } from "./pdf-link";
import styles from "./course-exams.module.css";

export function CourseExams({ course }: { course: Course }) {
  const groups = new Map<
    string,
    { label: string; years: Map<string, ExamGroup[]> }
  >();
  for (const exam of course.exams) {
    const key = exam.professorSlug ?? "__unknown__";
    if (!groups.has(key))
      groups.set(key, {
        label:
          exam.professor ||
          (key === "__catedra__"
            ? labels.coordinated
            : labels.unknownProfessor),
        years: new Map(),
      });
    const years = groups.get(key)!.years;
    if (!years.has(exam.year)) years.set(exam.year, []);
    years.get(exam.year)!.push(exam);
  }
  const partials = [...new Set(course.exams.map((exam) => exam.parcial))]
    .sort((a, b) => a.localeCompare(b, "es", { numeric: true }))
    .map((value) => ({ value, label: partialLabel(value) }));
  return (
    <ExamFilter partials={partials}>
      {[...groups].map(([key, group]) => (
        <section
          className={`professor-section ${styles["professor-section"]}`}
          key={key}
        >
          <h2 className={`professor-heading ${styles["professor-heading"]}`}>
            {group.label}
          </h2>
          {[...group.years].map(([year, exams]) => (
            <details
              className={`exam-section ${styles["exam-section"]}`}
              key={year}
            >
              <summary>
                <h3>{year}</h3>
                <span data-exam-count>
                  {exams.length}{" "}
                  {exams.length === 1 ? labels.exam : labels.exams}
                </span>
              </summary>
              {[...new Set(exams.map((exam) => exam.semester))].map(
                (period) => {
                  const semester =
                    period === "V"
                      ? labels.summer
                      : `${labels.semester} ${period === "IS" ? "I" : "II"}`;
                  return (
                    <section
                      className={`exam-period ${styles["exam-period"]}`}
                      key={period}
                    >
                      <h4
                        className={`period-heading ${styles["period-heading"]}`}
                      >
                        {semester}
                      </h4>
                      <ul className={`exam-list ${styles["exam-list"]}`}>
                        {exams
                          .filter((exam) => exam.semester === period)
                          .map((exam) => {
                            const label = examLabel(exam);
                            const title = `${course.name} · ${label} · ${semester} ${year}`;
                            return (
                              <li
                                className={`exam-row ${styles["exam-row"]}`}
                                key={exam.id}
                                data-partial={exam.parcial}
                              >
                                <h5
                                  className={`exam-label ${styles["exam-label"]}`}
                                >
                                  {label}
                                </h5>
                                <div
                                  className={`exam-actions ${styles["exam-actions"]}`}
                                >
                                  {exam.statement && (
                                    <PdfLink
                                      path={exam.statement}
                                      title={`${title} · ${labels.statement}`}
                                      label={labels.statement}
                                      primary
                                    />
                                  )}
                                  {exam.solution && (
                                    <PdfLink
                                      path={exam.solution}
                                      title={`${title} · ${labels.solution}`}
                                      label={labels.solution}
                                    />
                                  )}
                                </div>
                              </li>
                            );
                          })}
                      </ul>
                    </section>
                  );
                },
              )}
            </details>
          ))}
        </section>
      ))}
    </ExamFilter>
  );
}
