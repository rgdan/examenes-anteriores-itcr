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
  const disclosure = useRef<HTMLDetailsElement>(null);
  const id = useId();
  const [selected, setSelected] = useState("");
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    const mobile = matchMedia("(max-width: 600px)");
    const sync = () => {
      if (disclosure.current) disclosure.current.open = !mobile.matches;
    };
    sync();
    setReady(true);
    mobile.addEventListener("change", sync);
    return () => mobile.removeEventListener("change", sync);
  }, []);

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
    setSelected(partial);
  }

  return (
    <div className="course-exams" ref={root}>
      <details className="exam-filter-disclosure" ref={disclosure} hidden={!ready}>
        <summary aria-label={labels.filterExams}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 4h18l-7 8v7l-4 2v-9Z" />
          </svg>
          {selected && <span>{partials.find(({ value }) => value === selected)?.label}</span>}
        </summary>
        <div className="exam-filter">
          <label htmlFor={id}>{labels.showExams}</label>
          <select id={id} defaultValue="" onChange={(event) => filter(event.target.value)}>
            <option value="">{labels.allExams}</option>
            {partials.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      </details>
      <p className="sr-only" role="status">
        {count !== null && `${count} ${count === 1 ? labels.exam : labels.exams}`}
      </p>
      {children}
    </div>
  );
}
