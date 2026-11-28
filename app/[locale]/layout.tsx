import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Document } from "../../components/document";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (locale !== "es" && locale !== "en") notFound();
  return <Document locale={locale}>{children}</Document>;
}
