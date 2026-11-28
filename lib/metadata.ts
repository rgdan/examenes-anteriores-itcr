import type { Metadata } from "next";
import { absolute, type Locale } from "./paths";
import { strings } from "./i18n";

export function pageMetadata(
  locale: Locale,
  path: string,
  title?: string,
  description?: string,
  image = `site-${locale}.png`,
): Metadata {
  const t = strings(locale);
  const pageTitle = title ? `${title} | ${t.name} ITCR` : `${t.name} ITCR`;
  const text = description || t.intro;
  return {
    title: pageTitle,
    description: text,
    alternates: { canonical: absolute(path) },
    openGraph: {
      type: "website",
      siteName: `${t.name} ITCR`,
      title: pageTitle,
      description: text,
      url: absolute(path),
      locale: locale === "es" ? "es_CR" : "en_US",
      images: [
        {
          url: absolute(`/og/${image}`),
          width: 1200,
          height: 630,
          alt: title ? `${title} · ${t.name} ITCR` : `${t.name} ITCR`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: pageTitle,
      description: text,
      images: [absolute(`/og/${image}`)],
    },
    icons: { icon: absolute("/favicon.svg") },
  };
}
