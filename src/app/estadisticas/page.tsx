import { RecentAdditions } from "../../components/recent-additions";
import { SiteShell } from "../../components/site-shell";
import { getArchiveStatistics } from "../../lib/catalog";
import { labels } from "../../lib/labels";
import { pageMetadata } from "../../lib/metadata";
import { statisticsPath } from "../../lib/paths";
import styles from "./page.module.css";

export const metadata = pageMetadata(
  statisticsPath,
  labels.statistics,
  labels.statisticsDescription,
);

export default function Page() {
  const stats = getArchiveStatistics();
  const numberFormat = new Intl.NumberFormat("es-CR");

  return (
    <SiteShell>
      <div className={styles.page}>
        <h1>{labels.statistics}</h1>
        <p>{labels.statisticsDescription}</p>
        <dl className={styles.totals}>
          {([
            [labels.pdfs, stats.pdfs],
            [labels.subjectsHeading, stats.subjects],
            [labels.schools, stats.schools],
          ] as const).map(([label, count]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{numberFormat.format(count)}</dd>
            </div>
          ))}
        </dl>
        <section aria-labelledby="recent-exams">
          <h2 id="recent-exams">{labels.recentlyAdded}</h2>
          <p>{labels.recentAdditionsDescription}</p>
          <RecentAdditions />
        </section>
      </div>
    </SiteShell>
  );
}
