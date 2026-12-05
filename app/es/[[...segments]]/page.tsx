import { getCatalog, getCourse } from "../../../lib/catalog";
import { privacyPath } from "../../../lib/paths";
import { pageMetadata } from "../../../lib/metadata";
import { labels } from "../../../lib/labels";
import { RoutedPage } from "../../../components/pages";

type Params = { segments?: string[] };
export const dynamicParams = false;
export function generateStaticParams() {
  return [
    { segments: [] },
    { segments: ["privacidad"] },
    ...getCatalog().schools.map((school) => ({ segments: [school.slug] })),
    ...getCatalog().courses.map((course) => ({
      segments: [course.school, course.slug],
    })),
  ];
}
export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}) {
  const { segments = [] } = await params;
  const path = `/es/${segments.length ? segments.map(encodeURIComponent).join("/") + "/" : ""}`;
  if (path === privacyPath) return pageMetadata(path, labels.privacy);
  const school = getCatalog().schools.find((item) => item.slug === segments[0]);
  if (school && segments.length === 1)
    return pageMetadata(
      path,
      school.name,
      `${school.name} · ${school.courses.length} ${labels.subjects}. ${labels.intro}`,
      `school-${school.slug}.png`,
    );
  const course =
    segments.length === 2 ? getCourse(segments[0], segments[1]) : null;
  if (course)
    return pageMetadata(
      path,
      `${course.name} · ${course.schoolName}`,
      `${course.name}${course.code ? ` (${course.code})` : ""} · ${course.schoolName}. ${course.examCount} ${labels.exams}.`,
      `course-${course.school}-${course.slug}.png`,
    );
  return pageMetadata(path);
}
export default async function Page({ params }: { params: Promise<Params> }) {
  const { segments } = await params;
  return <RoutedPage segments={segments} />;
}
