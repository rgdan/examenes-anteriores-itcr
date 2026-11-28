export const BASE_PATH = "/examenes-anteriores-itcr";
export const ORIGIN = "https://rgdan.github.io";
export type Locale = "es" | "en";
export const locales: Locale[] = ["es", "en"];
export const href = (path: string) =>
  `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
export const coursePath = (locale: Locale, school: string, subject: string) =>
  `/${locale}/${encodeURIComponent(school)}/${encodeURIComponent(subject)}/`;
export const schoolPath = (locale: Locale, school: string) =>
  `/${locale}/${encodeURIComponent(school)}/`;
export const privacyPath = (locale: Locale) =>
  `/${locale}/${locale === "es" ? "privacidad" : "privacy"}/`;
export const absolute = (path: string) => `${ORIGIN}${href(path)}`;
