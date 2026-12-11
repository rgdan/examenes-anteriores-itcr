"use client";

import { useId, useMemo, useState } from "react";
import courseDirectoryStyles from "./course-directory.module.css";
import Link from "next/link";
import type { CourseSummary } from "../lib/domain.mjs";
import { foldText } from "../lib/domain.mjs";
import { coursePath } from "../lib/paths";
import { labels } from "../lib/labels";

export function CourseDirectory({ courses }: { courses: CourseSummary[] }) {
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
    <section aria-label={labels.subjects}>
      <search className={`search-box ${courseDirectoryStyles["search-box"]}`}>
        <label htmlFor={id}>{labels.search}</label>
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
            placeholder={labels.placeholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </search>
      <div className={`directory-toolbar ${courseDirectoryStyles["directory-toolbar"]}`}>
        <p role="status">
          {visible.length} {labels.results}
        </p>
      </div>
      {!visible.length && <p className={`state-message ${courseDirectoryStyles["state-message"]}`}>{labels.noResults}</p>}
      <ul className={`course-list ${courseDirectoryStyles["course-list"]}`}>
        {visible.map(({ course }) => (
          <li className={`course-row ${courseDirectoryStyles["course-row"]}`} key={course.id}>
            <Link
              prefetch={false}
              className={`course-main ${courseDirectoryStyles["course-main"]}`}
              href={coursePath(course.school, course.slug)}
            >
              <span className={`course-code ${courseDirectoryStyles["course-code"]}`}>{course.code || "ITCR"}</span>
              <div>
                <h2 className={`course-name ${courseDirectoryStyles["course-name"]}`}>{course.name}</h2>
                <p className={`course-meta ${courseDirectoryStyles["course-meta"]}`}>
                  {course.schoolName} <span aria-hidden="true">·</span>{" "}
                  {course.examCount} {course.examCount === 1 ? labels.exam : labels.exams}
                  {course.isDefunct && (
                    <span className="retired-label">{labels.retired}</span>
                  )}
                </p>
              </div>
              <span className={`course-open ${courseDirectoryStyles["course-open"]}`} aria-hidden="true">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
