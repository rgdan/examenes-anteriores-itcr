import { SiteShell } from "../components/site-shell";
import { CourseDirectory } from "../components/course-directory";
import { RecentAdditions } from "../components/recent-additions";
import styles from "../components/page-headings.module.css";
import { LegacyLinks } from "../components/chrome-controls";
import { pageMetadata } from "../lib/metadata";
import { getCatalog } from "../lib/catalog";
export const metadata = pageMetadata("/");
export default function Page() {
  const catalog = getCatalog();
  const routes = [
    "",
    ...catalog.schools.map((school) => school.slug),
    ...catalog.courses.map((course) => course.id),
  ];
  return (
    <>
      <LegacyLinks routes={routes} />
      <SiteShell home>
        <div className={`catalog-heading ${styles["catalog-heading"]}`}>
          <h1>
            Exámenes
            <br />
            anteriores.
          </h1>
          <span>ITCR</span>
        </div>
        <CourseDirectory courses={catalog.courses} />
        <RecentAdditions />
      </SiteShell>
    </>
  );
}
