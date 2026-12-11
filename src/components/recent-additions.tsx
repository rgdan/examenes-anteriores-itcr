import Link from "next/link";
import recentAdditionsStyles from "./recent-additions.module.css";
import { getRecentAdditions } from "../lib/catalog";
import { labels } from "../lib/labels";
import { coursePath } from "../lib/paths";

const dateFormat = new Intl.DateTimeFormat("es-CR", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});
const displayDate = (day: string) => dateFormat.format(new Date(`${day}T12:00:00Z`));

export function RecentAdditions() {
  const batches = getRecentAdditions();
  if (!batches.length) return <p>{labels.noRecentAdditions}</p>;
  return (
    <div className={`recent-additions ${recentAdditionsStyles["recent-additions"]}`}>
      <ul className={`recent-list ${recentAdditionsStyles["recent-list"]}`}>
        {batches.map(({ day, course, fileCount }) => (
          <li key={`${day}/${course.id}`}>
            <div>
              <Link prefetch={false} href={coursePath(course.school, course.slug)}>{course.name}</Link>
              <p>{fileCount} {fileCount === 1 ? labels.addedFile : labels.addedFiles}</p>
            </div>
            <time dateTime={day}>{displayDate(day)}</time>
          </li>
        ))}
      </ul>
    </div>
  );
}
