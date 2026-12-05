import type { Metadata } from "next";
import { absolute } from "./paths";
import { labels } from "./labels";

export function pageMetadata(
  path: string,
  title?: string,
  description?: string,
  image = "site.png",
): Metadata {
  const pageTitle = title ? `${title} | ${labels.name} ITCR` : `${labels.name} ITCR`;
  const text = description || labels.intro;
  return {
    title: pageTitle,
    description: text,
    alternates: { canonical: absolute(path) },
    openGraph: {
      type: "website",
      siteName: `${labels.name} ITCR`,
      title: pageTitle,
      description: text,
      url: absolute(path),
      locale: "es_CR",
      images: [
        {
          url: absolute(`/og/${image}`),
          width: 1200,
          height: 630,
          alt: title ? `${title} · ${labels.name} ITCR` : `${labels.name} ITCR`,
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
