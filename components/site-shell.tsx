import type { ReactNode } from "react";
import Link from "next/link";
import { getCatalog } from "../lib/catalog";
import { schoolPath, privacyPath } from "../lib/paths";
import { labels } from "../lib/labels";
import { Settings, SchoolPicker } from "./chrome-controls";

export function SiteShell({
  school,
  children,
  home = false,
}: {
  school?: string;
  children: ReactNode;
  home?: boolean;
}) {
  const { schools } = getCatalog();
  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <Link prefetch={false} className="brand" href="/es/">
            <span>
              Exámenes anteriores
              <small>ITCR</small>
            </span>
          </Link>
          <div className="header-actions">
            <Settings />
          </div>
        </div>
      </header>
      <div className="navigation-bar">
        <div className="navigation-inner">
          <Link
            prefetch={false}
            className="home-button"
            href="/es/"
            aria-label={labels.home}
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
            school={school}
            schools={schools.map(({ slug, name }) => ({ slug, name }))}
          />
          <nav className="school-navigation" aria-label={labels.schools}>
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
          </nav>
        </div>
      </div>
      <main id="main" className="main-content">
        {children}
      </main>
      <footer className="site-footer">
        <div>
          <p className="footer-name">Exámenes anteriores ITCR</p>
          <p>{labels.independent}</p>
        </div>
        <nav aria-label="Información">
          <a
            href="https://t.me/eeepycar"
            target="_blank"
            rel="noopener noreferrer"
          >
            {labels.contact}
          </a>
          <Link prefetch={false} href={privacyPath}>
            {labels.privacy}
          </Link>
          <a
            href="https://github.com/rgdan/examenes-anteriores-itcr"
            target="_blank"
            rel="noopener noreferrer"
          >
            Código fuente
          </a>
        </nav>
      </footer>
    </>
  );
}
