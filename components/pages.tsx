import { notFound } from "next/navigation";
import Link from "next/link";
import {
  getCatalog,
  getCourse,
  type Course,
  type ExamGroup,
} from "../lib/catalog";
import { coursePath, privacyPath, schoolPath, type Locale } from "../lib/paths";
import { examLabel, strings } from "../lib/i18n";
import { SiteShell } from "./site-shell";
import { CourseDirectory } from "./course-directory";
import { PdfLink } from "./pdf-link";
import { PrivacyContent } from "./privacy-content";

export function HomePage({ locale }: { locale: Locale }) {
  const t = strings(locale);
  const catalog = getCatalog();
  return (
    <SiteShell
      home
      locale={locale}
      alternatePath={`/${locale === "es" ? "en" : "es"}/`}
    >
      <div className="page-heading">
        <h1>{t.headline}</h1>
      </div>
      <CourseDirectory courses={catalog.courses} locale={locale} />
    </SiteShell>
  );
}

function CourseExams({ course, locale }: { course: Course; locale: Locale }) {
  const t = strings(locale);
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
          (key === "__catedra__" ? t.coordinated : t.unknownProfessor),
        years: new Map(),
      });
    const years = groups.get(key)!.years;
    if (!years.has(exam.year)) years.set(exam.year, []);
    years.get(exam.year)!.push(exam);
  }
  return (
    <div className="course-exams">
      {[...groups].map(([key, group]) => (
        <section className="professor-section" key={key}>
          <h2 className="professor-heading">{group.label}</h2>
          {[...group.years].map(([year, exams], index) => (
            <details className="exam-section" key={year} open={index === 0}>
              <summary>
                <h3>{year}</h3>
                <span>
                  {exams.length} {exams.length === 1 ? t.exam : t.exams}
                </span>
              </summary>
              {[...new Set(exams.map((exam) => exam.semester))].map(
                (period) => {
                  const semester =
                    period === "V"
                      ? t.summer
                      : `${t.semester} ${period === "IS" ? "I" : "II"}`;
                  return (
                    <section className="exam-period" key={period}>
                      <h4 className="period-heading">{semester}</h4>
                      <ul className="exam-list">
                        {exams
                          .filter((exam) => exam.semester === period)
                          .map((exam) => {
                            const label = examLabel(exam, locale);
                            const title = `${course.name} · ${label} · ${semester} ${year}`;
                            return (
                              <li className="exam-row" key={exam.id}>
                                <div className="exam-info">
                                  <h5>{label}</h5>
                                </div>
                                <div className="exam-actions">
                                  {exam.statement && (
                                    <PdfLink
                                      path={exam.statement}
                                      title={`${title} · ${t.statement}`}
                                      label={t.statement}
                                      locale={locale}
                                      primary
                                    />
                                  )}
                                  {exam.solution && (
                                    <PdfLink
                                      path={exam.solution}
                                      title={`${title} · ${t.solution}`}
                                      label={t.solution}
                                      locale={locale}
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
    </div>
  );
}

export function RoutedPage({
  locale,
  segments = [],
}: {
  locale: Locale;
  segments?: string[];
}) {
  if (!segments.length) return <HomePage locale={locale} />;
  const t = strings(locale);
  const other = locale === "es" ? "en" : "es";
  if (
    segments.length === 1 &&
    segments[0] === (locale === "es" ? "privacidad" : "privacy")
  )
    return (
      <SiteShell locale={locale} alternatePath={privacyPath(other)}>
        <PrivacyContent locale={locale} />
      </SiteShell>
    );
  const school = getCatalog().schools.find((item) => item.slug === segments[0]);
  if (!school || segments.length > 2) notFound();
  if (segments.length === 1)
    return (
      <SiteShell
        locale={locale}
        school={school.slug}
        alternatePath={schoolPath(other, school.slug)}
      >
        <nav
          className="breadcrumbs"
          aria-label={locale === "es" ? "Ubicación" : "Breadcrumb"}
        >
          <Link prefetch={false} href={`/${locale}/`}>
            {t.home}
          </Link>
          <span aria-hidden="true">/</span>
          <span>{school.name}</span>
        </nav>
        <div className="page-heading school-heading">
          <p className="page-kicker">{t.school}</p>
          <h1>{school.name}</h1>
        </div>
        <CourseDirectory courses={school.courses} locale={locale} />
      </SiteShell>
    );
  const course = getCourse(school.slug, segments[1]);
  if (!course) notFound();
  return (
    <SiteShell
      locale={locale}
      school={school.slug}
      alternatePath={coursePath(other, school.slug, course.slug)}
    >
      <nav
        className="breadcrumbs"
        aria-label={locale === "es" ? "Ubicación" : "Breadcrumb"}
      >
        <Link prefetch={false} href={`/${locale}/`}>
          {t.home}
        </Link>
        <span aria-hidden="true">/</span>
        <Link prefetch={false} href={schoolPath(locale, school.slug)}>
          {school.name}
        </Link>
      </nav>
      <div className="course-heading">
        <div>
          <p className="page-kicker">
            {course.code || t.course}
            {course.credits ? ` · ${course.credits} ${t.credits}` : ""}
          </p>
          <h1>{course.name}</h1>
          <p className="heading-description">
            {course.examCount} {course.examCount === 1 ? t.exam : t.exams} ·{" "}
            {course.pdfCount} {t.pdfs}
            {course.isDefunct && (
              <span className="retired-label">{t.retired}</span>
            )}
          </p>
        </div>
      </div>
      <CourseExams course={course} locale={locale} />
    </SiteShell>
  );
}
