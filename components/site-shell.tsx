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
          <SchoolPicker
            home={home}
            locale={locale}
            school={school}
            schools={schools.map(({ slug, name }) => ({ slug, name }))}
          />
          <nav className="school-navigation" aria-label={t.schools}>
            <Link
              prefetch={false}
              aria-current={home ? "page" : undefined}
              href={`/${locale}/`}
            >
              {t.browseAll}
            </Link>
            <span className="school-navigation-label">{t.chooseSchool}</span>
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
