import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  buildCatalog,
  buildCourse,
  type Catalog,
  type Course,
  type Payload,
} from "./domain.mjs";

export type {
  Catalog,
  Course,
  CourseSummary,
  ExamGroup,
  School,
} from "./domain.mjs";

let payload: Payload | undefined;
let catalog: Catalog | undefined;

export function getPayload(): Payload {
  return (payload ??= JSON.parse(
    readFileSync(join(process.cwd(), "index.json"), "utf8"),
  ) as Payload);
}

export function getCatalog(): Catalog {
  return (catalog ??= buildCatalog(getPayload()));
}

export function getCourse(school: string, subject: string): Course | null {
  return buildCourse(getPayload(), school, subject);
}
