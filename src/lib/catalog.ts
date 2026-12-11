import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildCatalog,
  buildCourse,
  type Catalog,
  type Course,
  type Payload,
} from "./domain.mjs";

export type { Course, ExamGroup } from "./domain.mjs";

let payload: Payload | undefined;
let catalog: Catalog | undefined;

function getPayload(): Payload {
  return (payload ??= JSON.parse(
    readFileSync(join(process.cwd(), ".generated/index.json"), "utf8"),
  ) as Payload);
}

export function getCatalog(): Catalog {
  return (catalog ??= buildCatalog(getPayload()));
}

export function getArchiveStatistics() {
  const catalog = getCatalog();
  return {
    pdfs: getPayload().items.length,
    subjects: catalog.courses.length,
    schools: catalog.schools.length,
  };
}

export function getCourse(school: string, subject: string): Course | null {
  return buildCourse(getPayload(), school, subject);
}

export function getRecentAdditions() {
  const source = getPayload();
  const batches = new Map<string, Payload["items"]>();
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Costa_Rica" });
  for (const item of source.items) {
    if (!item.addedAt) continue;
    const day = date.format(new Date(item.addedAt));
    const key = `${day}/${item.school}/${item.subject}`;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key)!.push(item);
  }
  return [...batches.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 3)
    .map(([key, items]) => ({
      day: key.slice(0, 10),
      fileCount: items.length,
      course: getCatalog().courses.find(
        (course) => course.school === items[0].school && course.slug === items[0].subject,
      )!,
    }));
}
