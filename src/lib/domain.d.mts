export interface ExamItem {
  addedAt?: string;
  path: string;
  school: string;
  subject: string;
  professor: string | null;
  year: string;
  semester: "IS" | "IIS" | "V";
  parcial: string;
  kind: "enunciado" | "solution";
  variant: "regular" | "extraordinario" | "suficiencia";
  variation: string | null;
}
export interface Payload {
  items: ExamItem[];
  schoolMetadata: Record<
    string,
    { properSpelling: string; informationBlurb: string }
  >;
  subjectMetadata: Record<
    string,
    {
      properSpelling: string;
      courseCode: string;
      creditAmount: number;
      isCoordinated: boolean;
      isDefunct: boolean;
      successorCourseCode?: string;
    }
  >;
}
export interface ExamGroup {
  id: string;
  professor: string | null;
  professorSlug: string | null;
  year: string;
  semester: ExamItem["semester"];
  parcial: string;
  variant: ExamItem["variant"];
  variation: string | null;
  statement: string | null;
  solution: string | null;
}
export interface CourseSummary {
  id: string;
  school: string;
  slug: string;
  name: string;
  schoolName: string;
  code: string;
  credits: number;
  isDefunct: boolean;
  examCount: number;
}
export interface Course extends CourseSummary {
  successor: Pick<CourseSummary, "school" | "slug" | "name" | "code"> | null;
  exams: ExamGroup[];
}
export interface School {
  slug: string;
  name: string;
  courses: CourseSummary[];
}
export interface Catalog {
  schools: School[];
  courses: CourseSummary[];
}
export function foldText(value: unknown): string;
export function buildCatalog(payload: Payload): Catalog;
export function buildCourse(
  payload: Payload,
  school: string,
  subject: string,
): Course | null;
