"use client";

import { useEffect, useId, useState } from "react";
import chromeControlsStyles from "./chrome-controls.module.css";
import Link from "next/link";
import { labels } from "../lib/labels";
import { BASE_PATH, schoolPath } from "../lib/paths";

export function SchoolPicker({
  schools,
  school,
}: {
  schools: { slug: string; name: string }[];
  school?: string;
}) {
  const id = useId();
  const current = schools.find((item) => item.slug === school)?.name;
  return (
    <nav className={`school-picker ${chromeControlsStyles["school-picker"]}`} aria-label={labels.schools}>
      <button type="button" popoverTarget={id} aria-controls={id}>
        <span>{current || labels.schools}</span>
        <span aria-hidden="true">⌄</span>
      </button>
      <div
        id={id}
        popover="auto"
        onClick={(event) => event.currentTarget.hidePopover?.()}
      >
        {schools.map((item) => (
          <Link
            prefetch={false}
            key={item.slug}
            href={schoolPath(item.slug)}
            aria-current={item.slug === school ? "location" : undefined}
          >
            {item.name}
          </Link>
        ))}
      </div>
    </nav>
  );
}

const THEME_KEY = "examenes-anteriores-itcr:appearance";
type Mode = "system" | "light" | "dark";
function applyMode(mode: Mode) {
  document
    .querySelector('meta[name="color-scheme"]')
    ?.setAttribute("content", mode === "system" ? "light dark" : mode);
}

export function Settings() {
  const [mode, setMode] = useState<Mode>("system");
  const [issue, setIssue] = useState(false);
  const id = useId();
  useEffect(() => {
    const read = () => {
      const value = document
        .querySelector('meta[name="color-scheme"]')
        ?.getAttribute("content");
      setMode(value === "light" || value === "dark" ? value : "system");
    };
    read();
    const sync = (event: StorageEvent) => {
      if (event.key !== THEME_KEY && event.key !== null) return;
      try {
        const value = localStorage.getItem(THEME_KEY);
        applyMode(value === "light" || value === "dark" ? value : "system");
        read();
      } catch {
        setIssue(true);
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function change(next: Mode) {
    applyMode(next);
    setMode(next);
    try {
      if (next === "system") localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, next);
    } catch {
      setIssue(true);
    }
  }
  return (
    <details
      className={`settings-menu ${chromeControlsStyles["settings-menu"]}`}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary aria-label={labels.settings}>
        <svg
          viewBox="0 0 24 24" width="23" height="23"
          fill="none" stroke="currentColor" strokeWidth="1.6"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
        >
          <path d="M9.6 3h4.8l.6 2.4 1.5.9 2.4-.7 2.4 4.2-1.8 1.7v1.8l1.8 1.7-2.4 4.2-2.4-.7-1.5.9-.6 2.4H9.6L9 19.4l-1.5-.9-2.4.7-2.4-4.2 1.8-1.7v-1.8L2.7 9.8l2.4-4.2 2.4.7L9 5.4Z" />
          <circle cx="12" cy="12.4" r="3.2" />
        </svg>
      </summary>
      <div className={`settings-panel ${chromeControlsStyles["settings-panel"]}`}>
        <fieldset>
          <legend>{labels.appearance}</legend>
          <div className={`theme-options ${chromeControlsStyles["theme-options"]}`}>
            {(["system", "light", "dark"] as const).map((value) => (
              <label key={value}>
                <input
                  type="radio"
                  name={id}
                  value={value}
                  checked={mode === value}
                  onChange={() => change(value)}
                />
                <span>{labels[value]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {issue && (
          <p role="status">
            La apariencia no se pudo guardar. Se aplicará solo en esta página.
          </p>
        )}
      </div>
    </details>
  );
}

export function LegacyLinks({ routes }: { routes: string[] }) {
  useEffect(() => {
    function navigate() {
      if (!location.hash.startsWith("#/")) return;
      try {
        const segments = location.hash
          .slice(2)
          .split("/")
          .filter(Boolean)
          .map(decodeURIComponent);
        if (
          segments.length > 2 ||
          segments.some((part) => !/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(part))
        )
          return;
        if (!routes.includes(segments.join("/"))) {
          location.replace(`${BASE_PATH}/`);
          return;
        }
        location.replace(
          `${BASE_PATH}/${segments.map(encodeURIComponent).join("/")}${segments.length ? "/" : ""}`,
        );
      } catch {
        /* Malformed bookmarks leave the Spanish directory usable. */
      }
    }
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, [routes]);
  return null;
}
