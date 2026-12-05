"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { labels } from "../lib/labels";

export function ExamFilter({
  partials,
  children,
}: {
  partials: { value: string; label: string }[];
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => setReady(true), []);

  function filter(partial: string) {
    if (!root.current) return;
    let matched = 0;
    for (const row of root.current.querySelectorAll<HTMLElement>(".exam-row")) {
      row.hidden = Boolean(partial) && row.dataset.partial !== partial;
      if (!row.hidden) matched++;
    }
    for (const period of root.current.querySelectorAll<HTMLElement>(".exam-period"))
      period.hidden = !period.querySelector(".exam-row:not([hidden])");
    for (const year of root.current.querySelectorAll<HTMLDetailsElement>(".exam-section")) {
      const visible = year.querySelectorAll(".exam-row:not([hidden])").length;
      year.hidden = visible === 0;
      year.open = Boolean(partial) && visible > 0;
      const total = year.querySelector<HTMLElement>("[data-exam-count]");
      if (total) total.textContent = `${visible} ${visible === 1 ? labels.exam : labels.exams}`;
    }
    for (const professor of root.current.querySelectorAll<HTMLElement>(".professor-section"))
      professor.hidden = !professor.querySelector(".exam-row:not([hidden])");
    setCount(matched);
  }

  return (
    <div className="course-exams" ref={root}>
      <div className="exam-filter" hidden={!ready}>
        <label htmlFor={id}>{labels.showExams}</label>
        <select id={id} defaultValue="" onChange={(event) => filter(event.target.value)}>
          <option value="">{labels.allExams}</option>
          {partials.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
      <p className="sr-only" role="status">
        {count !== null && `${count} ${count === 1 ? labels.exam : labels.exams}`}
      </p>
      {children}
    </div>
  );
}
