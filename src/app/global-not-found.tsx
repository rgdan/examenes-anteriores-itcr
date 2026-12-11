import type { Metadata } from "next";
import pageHeadingsStyles from "../components/page-headings.module.css";
import pdfLinkStyles from "../components/pdf-link.module.css";
import Link from "next/link";
import { Document } from "../components/document";
import { SiteShell } from "../components/site-shell";

export const metadata: Metadata = { title: "404 | Exámenes anteriores ITCR" };

export default function NotFound() {
  return (
    <Document>
      <SiteShell>
        <p className={`page-kicker ${pageHeadingsStyles["page-kicker"]}`}>404</p>
        <h1>No encontrado.</h1>
        <p>
          Esta página no está en el archivo.
        </p>
        <Link prefetch={false} href="/" className={`doc-link primary ${pdfLinkStyles["doc-link"]} ${pdfLinkStyles["primary"]}`}>
          Ver materias <span aria-hidden="true">→</span>
        </Link>
      </SiteShell>
    </Document>
  );
}
