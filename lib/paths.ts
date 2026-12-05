export const BASE_PATH = "/examenes-anteriores-itcr";
const ORIGIN = "https://rgdan.github.io";
export const href = (path: string) =>
  `${BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
export const coursePath = (school: string, subject: string) =>
  `/es/${encodeURIComponent(school)}/${encodeURIComponent(subject)}/`;
export const schoolPath = (school: string) =>
  `/es/${encodeURIComponent(school)}/`;
export const privacyPath = "/es/privacidad/";
export const absolute = (path: string) => `${ORIGIN}${href(path)}`;
