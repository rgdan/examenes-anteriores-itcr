import { notFound } from "next/navigation";
import { getCatalog, getCourse } from "../../../lib/catalog";
import { locales, privacyPath } from "../../../lib/paths";
import { pageMetadata } from "../../../lib/metadata";
import { strings } from "../../../lib/i18n";
import { RoutedPage } from "../../../components/pages";

type Params = { locale: string; segments?: string[] };
export const dynamicParams = false;
export function generateStaticParams() {
  return locales.flatMap((locale) => [
    { locale, segments: [] },
    { locale, segments: [locale === "es" ? "privacidad" : "privacy"] },
    ...getCatalog().schools.map((school) => ({
      locale,
      segments: [school.slug],
    })),
    ...getCatalog().courses.map((course) => ({
      locale,
      segments: [course.school, course.slug],
    })),
  ]);
}
export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}) {
  const { locale, segments = [] } = await params;
  if (locale !== "es" && locale !== "en") notFound();
  const t = strings(locale);
  const path = `/${locale}/${segments.length ? segments.map(encodeURIComponent).join("/") + "/" : ""}`;
  if (path === privacyPath(locale))
    return pageMetadata(locale, path, t.privacy);
  const school = getCatalog().schools.find((item) => item.slug === segments[0]);
  if (school && segments.length === 1)
    return pageMetadata(
      locale,
      path,
      school.name,
      `${school.name} · ${school.courses.length} ${t.subjects}. ${t.intro}`,
      `school-${locale}-${school.slug}.png`,
    );
  const course =
    segments.length === 2 ? getCourse(segments[0], segments[1]) : null;
  if (course)
    return pageMetadata(
      locale,
      path,
      `${course.name} · ${course.schoolName}`,
      `${course.name}${course.code ? ` (${course.code})` : ""} · ${course.schoolName}. ${course.examCount} ${t.exams}.`,
      `course-${locale}-${course.school}-${course.slug}.png`,
    );
  return pageMetadata(locale, path);
}
export default async function Page({ params }: { params: Promise<Params> }) {
  const { locale, segments } = await params;
  if (locale !== "es" && locale !== "en") notFound();
  return <RoutedPage locale={locale} segments={segments} />;
}
