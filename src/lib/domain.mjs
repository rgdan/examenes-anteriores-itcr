const label = (value) =>
  value
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
const compare = (a, b) => a.localeCompare(b, "es");

export function foldText(value) {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function groupsFor(items, coordinated) {
  const groups = new Map();
  for (const item of items) {
    const professorKey = coordinated
      ? item.semester === "V"
        ? item.professor || "__verano_unknown__"
        : "__catedra__"
      : item.professor;
    const groupKey = `${item.variant === "suficiencia" ? "SUFICIENCIA" : `${item.variant === "extraordinario" ? "EXTRA" : "NORMAL"}_${item.parcial}`}${item.variation ? `_${item.variation}` : ""}`;
    const id = JSON.stringify([
      item.school,
      item.subject,
      professorKey,
      item.year,
      item.semester,
      groupKey,
    ]);
    if (!groups.has(id)) {
      groups.set(id, {
        id,
        professor:
          professorKey && !professorKey.startsWith("__")
            ? label(professorKey)
            : null,
        professorSlug: professorKey,
        year: item.year,
        semester: item.semester,
        parcial: item.parcial,
        variant: item.variant,
        variation: item.variation || null,
        statement: null,
        solution: null,
      });
    }
    const group = groups.get(id);
    const document = item.kind === "enunciado" ? "statement" : "solution";
    if (group[document] !== null)
      throw new Error(
        `Duplicate exam document: ${group[document]} and ${item.path}`,
      );
    group[document] = item.path;
  }
  const rank = { regular: 0, extraordinario: 1, suficiencia: 2 };
  const semester = { IS: 0, IIS: 1, V: 2 };
  const partial = (value) =>
    value === "RP" ? Infinity : Number(value.slice(1));
  return [...groups.values()].sort(
    (a, b) =>
      compare(
        a.professor ||
          (a.professorSlug === "__catedra__"
            ? ""
            : "Verano (profesor desconocido)"),
        b.professor ||
          (b.professorSlug === "__catedra__"
            ? ""
            : "Verano (profesor desconocido)"),
      ) ||
      compare(b.year, a.year) ||
      semester[a.semester] - semester[b.semester] ||
      rank[a.variant] - rank[b.variant] ||
      (a.variant === "suficiencia"
        ? 0
        : partial(a.parcial) - partial(b.parcial) || 0) ||
      compare(a.variation || "", b.variation || ""),
  );
}

export function buildCatalog(payload) {
  const byCourse = new Map();
  for (const item of payload.items) {
    const id = `${item.school}/${item.subject}`;
    if (!byCourse.has(id)) byCourse.set(id, []);
    byCourse.get(id).push(item);
  }
  const schools = new Map();
  const courses = [];
  for (const [id, items] of byCourse) {
    const { school, subject } = items[0];
    const schoolMeta = payload.schoolMetadata[school] || {};
    const meta = payload.subjectMetadata[id] || {};
    const schoolName = schoolMeta.properSpelling || label(school);
    const exams = groupsFor(items, meta.isCoordinated !== false);
    const course = {
      id,
      school,
      slug: subject,
      name: meta.properSpelling || label(subject),
      schoolName,
      code: meta.courseCode || "",
      credits: meta.creditAmount ?? 0,
      isDefunct: Boolean(meta.isDefunct),
      examCount: exams.length,
    };
    if (!schools.has(school))
      schools.set(school, {
        slug: school,
        name: schoolName,
        courses: [],
      });
    schools.get(school).courses.push(course);
    courses.push(course);
  }
  courses.sort((a, b) => compare(a.name, b.name) || compare(a.id, b.id));
  const sortedSchools = [...schools.values()].sort(
    (a, b) => compare(a.name, b.name) || compare(a.slug, b.slug),
  );
  for (const school of sortedSchools)
    school.courses.sort(
      (a, b) => compare(a.name, b.name) || compare(a.id, b.id),
    );
  return { schools: sortedSchools, courses };
}

export function buildCourse(payload, school, subject) {
  const { courses } = buildCatalog(payload);
  const summary = courses.find(
    (course) => course.school === school && course.slug === subject,
  );
  if (!summary) return null;
  const successorCode = payload.subjectMetadata[summary.id]?.successorCourseCode;
  let successor = null;
  if (successorCode) {
    const matches = courses.filter(
      (course) => course.code.toUpperCase() === successorCode.toUpperCase(),
    );
    if (!summary.isDefunct || matches.length !== 1 || matches[0].isDefunct) {
      throw new Error(`Invalid successorCourseCode '${successorCode}' for ${summary.id}: expected one current course in the archive.`);
    }
    const { school, slug, name, code } = matches[0];
    successor = { school, slug, name, code };
  }
  const items = payload.items.filter(
    (item) => item.school === school && item.subject === subject,
  );
  return {
    ...summary,
    successor,
    exams: groupsFor(
      items,
      payload.subjectMetadata[summary.id]?.isCoordinated !== false,
    ),
  };
}
