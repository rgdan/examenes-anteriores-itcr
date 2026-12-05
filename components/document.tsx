import type { ReactNode } from "react";
import localFont from "next/font/local";
import { strings } from "../lib/i18n";
import type { Locale } from "../lib/paths";
import "../app/globals.css";

const archiveSans = localFont({
  src: "../assets/fonts/archive-sans-400_900-normal.woff2",
  weight: "400 900",
  display: "swap",
  variable: "--font-archive",
});

const themeBoot = `try{var v=localStorage.getItem("examenes-anteriores-itcr:appearance");if(v==="light"||v==="dark")document.querySelector('meta[name="color-scheme"]').content=v}catch{}`;

export function Document({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={archiveSans.variable}
    >
      <head>
        <meta
          name="color-scheme"
          content="light dark"
          suppressHydrationWarning
        />
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <meta name="theme-color" content="#4a413c" />
      </head>
      <body>
        <a className="skip-link" href="#main">
          {strings(locale).skip}
        </a>
        {children}
      </body>
    </html>
  );
}
