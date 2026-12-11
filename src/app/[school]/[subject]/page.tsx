import { notFound } from "next/navigation";
import { getCatalog, getCourse } from "../../../lib/catalog";
import { coursePath, schoolPath } from "../../../lib/paths";
import { pageMetadata } from "../../../lib/metadata";
import { labels } from "../../../lib/labels";
import Link from "next/link";
import { SiteShell } from "../../../components/site-shell";
import { CourseExams } from "../../../components/course-exams";
import styles from "../../../components/page-headings.module.css";

type Props = { params: Promise<{ school: string; subject: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getCatalog().courses.map((course) => ({
    school: course.school,
    subject: course.slug,
  }));
}

export async function generateMetadata({ params }: Props) {
  const { school, subject } = await params;
  const course = getCourse(school, subject);
  if (!course) notFound();
  return pageMetadata(
    coursePath(school, subject),
    `${course.name} · ${course.schoolName}`,
    `${course.name}${course.code ? ` (${course.code})` : ""} · ${course.schoolName}. ${course.examCount} ${labels.exams}.`,
    `course-${school}-${subject}.png`,
  );
}

export default async function Page({ params }: Props) {
  const { school, subject } = await params;
  const course = getCourse(school, subject);
  if (!course) notFound();
  return (
    <SiteShell school={course.school}>
      <nav
        className={`breadcrumbs ${styles["breadcrumbs"]}`}
        aria-label="Ubicación"
      >
        <Link prefetch={false} href="/">
          {labels.home}
        </Link>
        <span aria-hidden="true">/</span>
        <Link prefetch={false} href={schoolPath(course.school)}>
          {course.schoolName}
        </Link>
      </nav>
      <div className={`course-heading ${styles["course-heading"]}`}>
        <p className={`page-kicker ${styles["page-kicker"]}`}>
          {course.code || labels.course}
          {course.credits ? ` · ${course.credits} ${labels.credits}` : ""}
        </p>
        <h1>{course.name}</h1>
        {course.isDefunct && (
          <div
            className={`course-status ${styles["course-status"]}${course.successor ? " has-successor " + styles["has-successor"] : ""}`}
          >
            <span className="retired-label">{labels.retired}</span>
            {course.successor && (
              <Link
                className={`successor-link ${styles["successor-link"]}`}
                prefetch={false}
                href={coursePath(
                  course.successor.school,
                  course.successor.slug,
                )}
              >
                <span>
                  <span
                    className={`successor-label ${styles["successor-label"]}`}
                  >
                    {labels.currentCourse}
                  </span>
                  <strong>{course.successor.name}</strong>{" "}
                  <span
                    className={`successor-code ${styles["successor-code"]}`}
                  >
                    {course.successor.code}
                  </span>
                </span>
                <span
                  className={`successor-arrow ${styles["successor-arrow"]}`}
                  aria-hidden="true"
                >
                  →
                </span>
              </Link>
            )}
          </div>
        )}
      </div>
      <CourseExams course={course} />
    </SiteShell>
  );
}
