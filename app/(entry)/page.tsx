import { HomePage } from "../../components/pages";
import { LegacyLinks } from "../../components/chrome-controls";
import { pageMetadata } from "../../lib/metadata";
import { getCatalog } from "../../lib/catalog";
export const metadata = pageMetadata("es", "/es/");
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
      <HomePage locale="es" />
    </>
  );
}
