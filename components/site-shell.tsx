import type { ReactNode } from "react";
import Link from "next/link";
import { getCatalog } from "../lib/catalog";
import { schoolPath, privacyPath, type Locale } from "../lib/paths";
import { strings } from "../lib/i18n";
import { Settings, SchoolPicker } from "./chrome-controls";

export function SiteShell({
  locale,
  school,
  alternatePath,
  children,
  home = false,
}: {
  locale: Locale;
  school?: string;
  alternatePath: string;
  children: ReactNode;
  home?: boolean;
}) {
  const t = strings(locale);
  const { schools } = getCatalog();
  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link prefetch={false} className="brand" href={`/${locale}/`}>
            <span>
              Exámenes anteriores
              <small>ITCR</small>
            </span>
          </Link>
          <div className="header-actions">
            <Settings locale={locale} alternatePath={alternatePath} />
          </div>
        </div>
      </header>
      <div className="navigation-bar">
        <div className="navigation-inner">
          <Link
            prefetch={false}
            className="home-button"
            href={`/${locale}/`}
            aria-label={t.home}
            aria-current={home ? "page" : undefined}
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 10.5 12 3l9 7.5M5 9v12h5v-7h4v7h5V9" />
            </svg>
          </Link>
          <SchoolPicker
            locale={locale}
            school={school}
            schools={schools.map(({ slug, name }) => ({ slug, name }))}
          />
          <nav className="school-navigation" aria-label={t.schools}>
            {schools.map((item) => (
              <Link
                prefetch={false}
                key={item.slug}
                href={schoolPath(locale, item.slug)}
                aria-current={item.slug === school ? "location" : undefined}
              >
                {item.name}
              </Link>
            ))}
          </nav>
        </div>
      </div>
      <main id="main" className="main-content">
        {children}
      </main>
      <footer className="site-footer">
        <div>
          <p className="footer-name">Exámenes anteriores ITCR</p>
          <p>{t.independent}</p>
        </div>
        <nav aria-label={locale === "es" ? "Información" : "Information"}>
          <a
            href="https://t.me/eeepycar"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t.contact}
          </a>
          <Link prefetch={false} href={privacyPath(locale)}>
            {t.privacy}
          </Link>
          <a
            href="https://github.com/rgdan/examenes-anteriores-itcr"
            target="_blank"
            rel="noopener noreferrer"
          >
            {locale === "es" ? "Código fuente" : "Source code"}
          </a>
        </nav>
      </footer>
    </>
  );
}
