"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import type { CourseSummary } from "../lib/domain.mjs";
import { foldText } from "../lib/domain.mjs";
import { coursePath, type Locale } from "../lib/paths";
import { strings } from "../lib/i18n";

export function CourseDirectory({
  courses,
  locale,
}: {
  courses: CourseSummary[];
  locale: Locale;
}) {
  const t = strings(locale);
  const [query, setQuery] = useState("");
  const id = useId();
  const indexed = useMemo(
    () =>
      courses.map((course) => ({
        course,
        text: foldText(
          `${course.name} ${course.code} ${course.schoolName} ${course.slug}`,
        ),
      })),
    [courses],
  );
  const search = foldText(query.trim());
  const visible = indexed.filter(({ text }) => text.includes(search));
  return (
    <section aria-label={t.subjects}>
      <search className="search-box">
        <label htmlFor={id}>{t.search}</label>
        <div>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <circle
              cx="10"
              cy="10"
              r="6.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path d="m15 15 5 5" stroke="currentColor" strokeWidth="1.8" />
          </svg>
          <input
            id={id}
            type="search"
            autoComplete="off"
            placeholder={t.placeholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </search>
      <div className="directory-toolbar">
        <p role="status">
          {visible.length} {t.results}
        </p>
      </div>
      {!visible.length && <p className="state-message">{t.noResults}</p>}
      <ul className="course-list">
        {visible.map(({ course }) => (
          <li className="course-row" key={course.id}>
            <Link
              prefetch={false}
              className="course-main"
              href={coursePath(locale, course.school, course.slug)}
            >
              <span className="course-code">{course.code || "ITCR"}</span>
              <div>
                <h2 className="course-name">{course.name}</h2>
                <p className="course-meta">
                  {course.schoolName} <span aria-hidden="true">·</span>{" "}
                  {course.examCount} {course.examCount === 1 ? t.exam : t.exams}
                  {course.isDefunct && (
                    <span className="retired-label">{t.retired}</span>
                  )}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
