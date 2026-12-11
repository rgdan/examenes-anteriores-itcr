export const BASE_PATH = "/examenes-anteriores-itcr";
const ORIGIN = "https://rgdan.github.io";
export const href = (path: string) =>
  `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
export const coursePath = (school: string, subject: string) =>
  `/${encodeURIComponent(school)}/${encodeURIComponent(subject)}/`;
export const schoolPath = (school: string) =>
  `/${encodeURIComponent(school)}/`;
export const privacyPath = "/privacidad/";
export const recentAdditionsPath = "/agregados-recientemente/";
export const absolute = (path: string) => `${ORIGIN}${href(path)}`;
