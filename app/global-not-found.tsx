import type { Metadata } from "next";
import Link from "next/link";
import { Document } from "../components/document";
import { SiteShell } from "../components/site-shell";

export const metadata: Metadata = { title: "404 | Exámenes anteriores ITCR" };

export default function NotFound() {
  return (
    <Document locale="es">
      <SiteShell locale="es" alternatePath="/en/">
        <p className="page-kicker">404</p>
        <h1>No encontrado.</h1>
        <p className="heading-description">
          Esta página no está en el archivo.
        </p>
        <Link prefetch={false} href="/es/" className="doc-link primary">
          Ver materias <span aria-hidden="true">→</span>
        </Link>
      </SiteShell>
    </Document>
  );
}
