import type { ReactNode } from "react";
import localFont from "next/font/local";
import { labels } from "../lib/labels";
import { href } from "../lib/paths";
import "../app/globals.css";

const archiveSans = localFont({
  src: "../../assets/fonts/archive-sans-400_900-normal.woff2",
  weight: "400 900",
  display: "swap",
  variable: "--font-archive",
});

const themeBoot = `try{var v=localStorage.getItem("examenes-anteriores-itcr:appearance");if(v==="light"||v==="dark")document.querySelector('meta[name="color-scheme"]').content=v}catch{}`;

export function Document({ children }: { children: ReactNode }) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={archiveSans.variable}
    >
      <head>
        <link rel="icon" type="image/svg+xml" href={href("/favicon-neo.svg")} />
        <meta
          name="color-scheme"
          content="light dark"
          suppressHydrationWarning
        />
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <meta name="theme-color" content="#2349db" />
      </head>
      <body>
        <a className="skip-link" href="#main">
          {labels.skip}
        </a>
        {children}
      </body>
    </html>
  );
}
