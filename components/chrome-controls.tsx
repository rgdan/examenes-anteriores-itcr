"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { strings } from "../lib/i18n";
import { BASE_PATH, privacyPath, schoolPath, type Locale } from "../lib/paths";

export function SchoolPicker({
  locale,
  schools,
  school,
}: {
  locale: Locale;
  schools: { slug: string; name: string }[];
  school?: string;
}) {
  const router = useRouter();
  const id = useId();
  const current = school ? schoolPath(locale, school) : `/${locale}/`;
  return (
    <form
      className="school-picker"
      aria-label={strings(locale).schools}
      onSubmit={(event) => {
        event.preventDefault();
        const destination = new FormData(event.currentTarget).get("school");
        if (typeof destination === "string") router.push(destination);
      }}
    >
      <label htmlFor={id}>{strings(locale).schools}</label>
      <div>
        <select id={id} name="school" defaultValue={current} key={current}>
          <option value={`/${locale}/`}>{strings(locale).home}</option>
          {schools.map((item) => (
            <option key={item.slug} value={schoolPath(locale, item.slug)}>
              {item.name}
            </option>
          ))}
        </select>
        <button type="submit">{locale === "es" ? "Ver" : "Go"}</button>
      </div>
    </form>
  );
}

const THEME_KEY = "examenes-anteriores-itcr:appearance";
type Mode = "system" | "light" | "dark";
function applyMode(mode: Mode) {
  document
    .querySelector('meta[name="color-scheme"]')
    ?.setAttribute("content", mode === "system" ? "light dark" : mode);
}

export function Settings({
  locale,
  alternatePath,
}: {
  locale: Locale;
  alternatePath: string;
}) {
  const t = strings(locale);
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
        {t.settings}
        <span aria-hidden="true">⌄</span>
      </summary>
      <div className="settings-panel">
        <div className="settings-language">
          <strong>{locale === "es" ? "Idioma" : "Language"}</strong>
          <Link
            prefetch={false}
            href={alternatePath}
            hrefLang={locale === "es" ? "en" : "es"}
            lang={locale === "es" ? "en" : "es"}
          >
            {locale === "es" ? "English" : "Español"}
          </Link>
        </div>
        <fieldset>
          <legend>{t.appearance}</legend>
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
                <span>{t[value]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {issue && (
          <p role="status">
            {locale === "es"
              ? "La apariencia no se pudo guardar. Se aplicará solo en esta página."
              : "Appearance could not be saved. It applies only to this page."}
          </p>
        )}
        <Link prefetch={false} href={privacyPath(locale)}>
          {t.privacy}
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
