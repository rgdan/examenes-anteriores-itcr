import type { ReactNode } from "react";
import { Document } from "../../components/document";
export default function EntryLayout({ children }: { children: ReactNode }) {
  return <Document locale="es">{children}</Document>;
}
