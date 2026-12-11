import { notFound } from "next/navigation";
import courseExamsStyles from "./course-exams.module.css";
import pageHeadingsStyles from "./page-headings.module.css";
import Link from "next/link";
import {
  getCatalog,
  getCourse,
  type Course,
  type ExamGroup,
} from "../lib/catalog";
import { coursePath, schoolPath } from "../lib/paths";
import { examLabel, partialLabel, labels } from "../lib/labels";
import { SiteShell } from "./site-shell";
import { CourseDirectory } from "./course-directory";
import { PdfLink } from "./pdf-link";
import { PrivacyContent } from "./privacy-content";
import { ExamFilter } from "./exam-filter";
import { RecentAdditions } from "./recent-additions";

export function HomePage() {
  const catalog = getCatalog();
  return (
    <SiteShell home>
      <div className={`catalog-heading ${pageHeadingsStyles["catalog-heading"]}`}>
        <h1>Exámenes<br />anteriores.</h1>
        <span>ITCR</span>
      </div>
      <CourseDirectory courses={catalog.courses} />
      <RecentAdditions />
    </SiteShell>
  );
}

function CourseExams({ course }: { course: Course }) {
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
          (key === "__catedra__" ? labels.coordinated : labels.unknownProfessor),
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
        <section className={`professor-section ${courseExamsStyles["professor-section"]}`} key={key}>
          <h2 className={`professor-heading ${courseExamsStyles["professor-heading"]}`}>{group.label}</h2>
          {[...group.years].map(([year, exams]) => (
            <details className={`exam-section ${courseExamsStyles["exam-section"]}`} key={year}>
              <summary>
                <h3>{year}</h3>
                <span data-exam-count>
                  {exams.length} {exams.length === 1 ? labels.exam : labels.exams}
                </span>
              </summary>
              {[...new Set(exams.map((exam) => exam.semester))].map(
                (period) => {
                  const semester =
                    period === "V"
                      ? labels.summer
                      : `${labels.semester} ${period === "IS" ? "I" : "II"}`;
                  return (
                    <section className={`exam-period ${courseExamsStyles["exam-period"]}`} key={period}>
                      <h4 className={`period-heading ${courseExamsStyles["period-heading"]}`}>{semester}</h4>
                      <ul className={`exam-list ${courseExamsStyles["exam-list"]}`}>
                        {exams
                          .filter((exam) => exam.semester === period)
                          .map((exam) => {
                            const label = examLabel(exam);
                            const title = `${course.name} · ${label} · ${semester} ${year}`;
                            return (
                              <li className={`exam-row ${courseExamsStyles["exam-row"]}`} key={exam.id} data-partial={exam.parcial}>
                                <h5 className={`exam-label ${courseExamsStyles["exam-label"]}`}>{label}</h5>
                                <div className={`exam-actions ${courseExamsStyles["exam-actions"]}`}>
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

export function RoutedPage({ segments }: { segments: string[] }) {
  if (segments.length === 1 && segments[0] === "privacidad")
    return (
      <SiteShell>
        <PrivacyContent />
      </SiteShell>
    );
  const school = getCatalog().schools.find((item) => item.slug === segments[0]);
  if (!school || segments.length > 2) notFound();
  if (segments.length === 1)
    return (
      <SiteShell school={school.slug}>
        <nav className={`breadcrumbs ${pageHeadingsStyles["breadcrumbs"]}`} aria-label="Ubicación">
          <Link prefetch={false} href="/">
            {labels.home}
          </Link>
          <span aria-hidden="true">/</span>
          <span>{school.name}</span>
        </nav>
        <div className={`page-heading school-heading ${pageHeadingsStyles["page-heading"]} ${pageHeadingsStyles["school-heading"]}`}>
          <p className={`page-kicker ${pageHeadingsStyles["page-kicker"]}`}>{labels.school}</p>
          <h1>{school.name}</h1>
        </div>
        <CourseDirectory courses={school.courses} />
      </SiteShell>
    );
  const course = getCourse(school.slug, segments[1]);
  if (!course) notFound();
  return (
    <SiteShell school={school.slug}>
      <nav className={`breadcrumbs ${pageHeadingsStyles["breadcrumbs"]}`} aria-label="Ubicación">
        <Link prefetch={false} href="/">
          {labels.home}
        </Link>
        <span aria-hidden="true">/</span>
        <Link prefetch={false} href={schoolPath(school.slug)}>
          {school.name}
        </Link>
      </nav>
      <div className={`course-heading ${pageHeadingsStyles["course-heading"]}`}>
        <p className={`page-kicker ${pageHeadingsStyles["page-kicker"]}`}>
          {course.code || labels.course}
          {course.credits ? ` · ${course.credits} ${labels.credits}` : ""}
        </p>
        <h1>{course.name}</h1>
        {course.isDefunct && (
          <div className={`course-status ${pageHeadingsStyles["course-status"]}${course.successor ? " has-successor " + pageHeadingsStyles["has-successor"] : ""}`}>
            <span className="retired-label">{labels.retired}</span>
            {course.successor && (
              <Link className={`successor-link ${pageHeadingsStyles["successor-link"]}`} prefetch={false} href={coursePath(course.successor.school, course.successor.slug)}>
                <span>
                  <span className={`successor-label ${pageHeadingsStyles["successor-label"]}`}>{labels.currentCourse}</span>
                  <strong>{course.successor.name}</strong>{" "}
                  <span className={`successor-code ${pageHeadingsStyles["successor-code"]}`}>{course.successor.code}</span>
                </span>
                <span className={`successor-arrow ${pageHeadingsStyles["successor-arrow"]}`} aria-hidden="true">→</span>
              </Link>
            )}
          </div>
        )}
      </div>
      <CourseExams course={course} />
    </SiteShell>
  );
}
