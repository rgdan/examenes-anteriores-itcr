import { notFound } from "next/navigation";
import { getCatalog } from "../../lib/catalog";
import { schoolPath } from "../../lib/paths";
import { pageMetadata } from "../../lib/metadata";
import { labels } from "../../lib/labels";
import Link from "next/link";
import { SiteShell } from "../../components/site-shell";
import { CourseDirectory } from "../../components/course-directory";
import styles from "../../components/page-headings.module.css";

type Props = { params: Promise<{ school: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getCatalog().schools.map((school) => ({ school: school.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { school: slug } = await params;
  const school = getCatalog().schools.find((item) => item.slug === slug);
  if (!school) notFound();
  return pageMetadata(
    schoolPath(slug),
    school.name,
    `${school.name} · ${school.courses.length} ${labels.subjects}. ${labels.intro}`,
    `school-${slug}.png`,
  );
}

export default async function Page({ params }: Props) {
  const { school: slug } = await params;
  const school = getCatalog().schools.find((item) => item.slug === slug);
  if (!school) notFound();
  return (
    <SiteShell school={school.slug}>
      <nav
        className={`breadcrumbs ${styles["breadcrumbs"]}`}
        aria-label="Ubicación"
      >
        <Link prefetch={false} href="/">
          {labels.home}
        </Link>
        <span aria-hidden="true">/</span>
        <span>{school.name}</span>
      </nav>
      <div
        className={`page-heading school-heading ${styles["page-heading"]} ${styles["school-heading"]}`}
      >
        <p className={`page-kicker ${styles["page-kicker"]}`}>
          {labels.school}
        </p>
        <h1>{school.name}</h1>
      </div>
      <CourseDirectory courses={school.courses} />
    </SiteShell>
  );
}
