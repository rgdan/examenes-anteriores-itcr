"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { labels } from "../lib/labels";
import { BASE_PATH, privacyPath, schoolPath } from "../lib/paths";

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
    <nav className="school-picker" aria-label={labels.schools}>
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
      className="settings-menu"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary>
        {labels.settings}
        <span aria-hidden="true">⌄</span>
      </summary>
      <div className="settings-panel">
        <fieldset>
          <legend>{labels.appearance}</legend>
          <div className="theme-options">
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
        <Link prefetch={false} href={privacyPath}>
          {labels.privacy}
        </Link>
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
          location.replace(`${BASE_PATH}/es/`);
          return;
        }
        location.replace(
          `${BASE_PATH}/es/${segments.map(encodeURIComponent).join("/")}${segments.length ? "/" : ""}`,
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
