#!/usr/bin/env node

/**
 * @file Node CLI that scans exams/, validates paths and filenames, and writes .generated/index.json.
 */

/**
 * @typedef {"enunciado" | "solution"} ExamKind
 */

/**
 * @typedef {"regular" | "extraordinario" | "suficiencia"} ExamVariant
 */

/**
 * @typedef {"IS" | "IIS" | "V"} SemesterCode
 */

/**
 * @typedef {Object} ExamItem
 * @property {string} path - Public URL to the PDF
 * @property {string} school - School folder slug
 * @property {string} subject - Subject folder slug
 * @property {string|null} professor - Professor folder slug, or null for coordinated subjects
 * @property {string} year - Four-digit year
 * @property {SemesterCode} semester
 * @property {string} parcial - Parcial code (e.g. P1, RP, S)
 * @property {ExamKind} kind
 * @property {string} kindCode - E for enunciado, S for solution
 * @property {ExamVariant} variant
 * @property {string|null} variation
 * @property {string} fileName
 */

/**
 * @typedef {Object} SchoolMetadata
 * @property {string} properSpelling - Display name for the school
 * @property {string} informationBlurb - Archive description, retained for metadata validation
 */

/**
 * @typedef {Object} SubjectMetadata
 * @property {string} properSpelling - Display name for the subject
 * @property {string} courseCode - Official course code (e.g. MA1102)
 * @property {number} creditAmount
 * @property {boolean} isCoordinated - When true, exams live directly under the subject folder
 * @property {boolean} isDefunct - When true, indicates course is no longer offered
 * @property {string} [successorCourseCode] - Code of the current course replacing this one
 */

/**
 * @typedef {Object} ParsedFileCode
 * @property {string} parcial
 * @property {SemesterCode} semester
 * @property {string} year
 * @property {string} kindCode
 * @property {ExamKind} kind
 * @property {ExamVariant} variant
 * @property {string|null} variation
 */

/**
 * @typedef {Object} ReadJsonResult
 * @property {*} data - Parsed JSON value
 * @property {string} relativePath - Path relative to the repo root
 */

const fs = require("node:fs");
const path = require("node:path");

const REPO_ROOT = path.resolve(__dirname, "..");
const EXAMS_DIR = process.env.EXAMS_DIR ? path.resolve(process.env.EXAMS_DIR) : path.join(REPO_ROOT, "exams");
const EXAMS_BASE_URL = "exams";
const OUTPUT_FILE = path.join(REPO_ROOT, ".generated/index.json");

const SUBJECT_PATTERN = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
const SCHOOL_PATTERN = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
const PROFESSOR_PATTERN = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
// A second _E marks extraordinario; a final _V<number> keeps variations separate.
const REGULAR_CODE_PATTERN = /^(P([1-9][0-9]*)|RP)_(IS|IIS|V)_([0-9]{4})_([ES])(?:_(E))?(?:_(V[0-9]+))?$/i;
const SUFICIENCIA_CODE_PATTERN = /^S_(IS|IIS|V)_([0-9]{4})_([ES])(?:_(V[0-9]+))?$/i;
const METADATA_FILE_NAME = "metadata.json";
const SEMESTER_ORDER = { IS: 1, IIS: 2, V: 3 };
const VERANO_FOLDER = "verano";
const VARIANT_ORDER = { regular: 0, extraordinario: 1, suficiencia: 2 };

const subjectMetadataCache = new Map();

/**
 * Parses an exam PDF filename into structured fields.
 *
 * @param {string} fileName
 * @returns {ParsedFileCode|null} Null when the filename does not match any pattern
 */
function parseFileCode(fileName) {
  const baseName = fileName.replace(/\.pdf$/i, "");
  const suficienciaMatch = baseName.match(SUFICIENCIA_CODE_PATTERN);
  if (suficienciaMatch) {
    const semester = suficienciaMatch[1].toUpperCase();
    const year = suficienciaMatch[2];
    const kindCode = suficienciaMatch[3].toUpperCase();
    const variation = suficienciaMatch[4] ? suficienciaMatch[4].toUpperCase() : null;

    return {
      parcial: "S",
      semester,
      year,
      kindCode,
      kind: kindCode === "E" ? "enunciado" : "solution",
      variant: "suficiencia",
      variation
    };
  }

  const match = baseName.match(REGULAR_CODE_PATTERN);

  if (!match) {
    return null;
  }

  const parcialToken = match[1].toUpperCase();
  const semester = match[3].toUpperCase();
  const year = match[4];
  const kindCode = match[5].toUpperCase();
  const variantCode = match[6] ? match[6].toUpperCase() : null;
  const variation = match[7] ? match[7].toUpperCase() : null;

  const parcial = parcialToken;
  const variant = variantCode === "E" ? "extraordinario" : "regular";

  return {
    parcial,
    semester,
    year,
    kindCode,
    kind: kindCode === "E" ? "enunciado" : "solution",
    variant,
    variation
  };
}

function variantSort(a, b) {
  return (VARIANT_ORDER[a.variant] ?? 99) - (VARIANT_ORDER[b.variant] ?? 99) || (a.variant || "").localeCompare(b.variant || "");
}

function semesterSort(a, b) {
  return (SEMESTER_ORDER[a.semester] || 99) - (SEMESTER_ORDER[b.semester] || 99) || a.semester.localeCompare(b.semester);
}

function parcialSort(a, b) {
  if (a.parcial === b.parcial) {
    return 0;
  }
  if (a.parcial === "RP") {
    return 1;
  }
  if (b.parcial === "RP") {
    return -1;
  }
  const numA = Number.parseInt(a.parcial.replace("P", ""), 10);
  const numB = Number.parseInt(b.parcial.replace("P", ""), 10);
  if (!Number.isNaN(numA) && !Number.isNaN(numB)) {
    return numA - numB;
  }
  return a.parcial.localeCompare(b.parcial);
}

function sorted(array) {
  return array.slice().sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
}

function titleFromSlug(value) {
  return value
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (match) => match.toUpperCase());
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function assertString(value, fieldName, relativePath) {
  if (typeof value !== "string") {
    throw new Error(`Invalid '${fieldName}' in ${relativePath}. Expected a string.`);
  }
  return value;
}

function assertNonEmptyString(value, fieldName, relativePath) {
  const stringValue = assertString(value, fieldName, relativePath).trim();
  if (!stringValue) {
    throw new Error(`Invalid '${fieldName}' in ${relativePath}. Value cannot be empty.`);
  }
  return stringValue;
}

function assertBoolean(value, fieldName, relativePath) {
  if (typeof value !== "boolean") {
    throw new Error(`Invalid '${fieldName}' in ${relativePath}. Expected a boolean.`);
  }
  return value;
}

function assertNumber(value, fieldName, relativePath) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new Error(`Invalid '${fieldName}' in ${relativePath}. Expected a number.`);
  }
  return value;
}

/**
 * Reads and parses a JSON file synchronously.
 *
 * @param {string} absolutePath
 * @returns {ReadJsonResult}
 * @throws {Error} When the file cannot be read or contains invalid JSON
 */
function readJsonFile(absolutePath) {
  const relativePath = path.relative(REPO_ROOT, absolutePath).split(path.sep).join("/");
  let raw;

  try {
    raw = fs.readFileSync(absolutePath, "utf8");
  } catch (error) {
    throw new Error(`Could not read ${relativePath}: ${error.message}`);
  }

  try {
    return {
      data: JSON.parse(raw),
      relativePath
    };
  } catch (error) {
    throw new Error(`Invalid JSON in ${relativePath}: ${error.message}`);
  }
}

function defaultSchoolMetadata(school) {
  return {
    properSpelling: titleFromSlug(school),
    informationBlurb: ""
  };
}

function defaultSubjectMetadata(subject) {
  return {
    properSpelling: titleFromSlug(subject),
    courseCode: "",
    creditAmount: 0,
    isCoordinated: true,
    isDefunct: false
  };
}

/**
 * Validates and normalizes school metadata.json contents.
 *
 * @param {*} data
 * @param {string} relativePath
 * @returns {SchoolMetadata}
 * @throws {Error}
 */
function validateSchoolMetadataFile(data, relativePath) {
  if (!isPlainObject(data)) {
    throw new Error(`Invalid metadata format in ${relativePath}. Expected a JSON object.`);
  }

  return {
    properSpelling: assertNonEmptyString(data.properSpelling, "properSpelling", relativePath),
    informationBlurb: assertString(data.informationBlurb, "informationBlurb", relativePath)
  };
}

/**
 * Validates and normalizes subject metadata.json contents.
 * creditAmount must be a non-negative integer.
 *
 * @param {*} data
 * @param {string} relativePath
 * @returns {SubjectMetadata}
 * @throws {Error}
 */
function validateSubjectMetadataFile(data, relativePath) {
  if (!isPlainObject(data)) {
    throw new Error(`Invalid metadata format in ${relativePath}. Expected a JSON object.`);
  }

  const creditAmount = assertNumber(data.creditAmount, "creditAmount", relativePath);
  if (creditAmount < 0 || !Number.isInteger(creditAmount)) {
    throw new Error(`Invalid 'creditAmount' in ${relativePath}. Expected an integer >= 0.`);
  }

  let successorCourseCode;
  if (data.successorCourseCode !== undefined) {
    successorCourseCode = assertNonEmptyString(data.successorCourseCode, "successorCourseCode", relativePath).toUpperCase();
    if (!/^[A-Z]{2}[0-9]{4}$/.test(successorCourseCode) || data.isDefunct !== true) {
      throw new Error(`Invalid 'successorCourseCode' in ${relativePath}. Expected a course code on a discontinued course.`);
    }
  }

  return {
    properSpelling: assertNonEmptyString(data.properSpelling, "properSpelling", relativePath),
    courseCode: assertString(data.courseCode, "courseCode", relativePath).trim(),
    creditAmount,
    isCoordinated: assertBoolean(data.isCoordinated, "isCoordinated", relativePath),
    isDefunct: assertBoolean(data.isDefunct, "isDefunct", relativePath),
    ...(successorCourseCode ? { successorCourseCode } : {})
  };
}

/**
 * Loads school metadata from exams/<school>/metadata.json, or returns defaults.
 *
 * @param {string} school
 * @returns {SchoolMetadata}
 */
function loadSchoolMetadata(school) {
  const absolutePath = path.join(EXAMS_DIR, school, METADATA_FILE_NAME);
  if (!fs.existsSync(absolutePath)) {
    return defaultSchoolMetadata(school);
  }

  const { data, relativePath } = readJsonFile(absolutePath);
  return validateSchoolMetadataFile(data, relativePath);
}

/**
 * Loads subject metadata from exams/<school>/<subject>/metadata.json, with caching.
 * Returns defaults when the file is missing.
 *
 * @param {string} school
 * @param {string} subject
 * @returns {SubjectMetadata}
 */
function loadSubjectMetadata(school, subject) {
  const cacheKey = `${school}/${subject}`;
  if (subjectMetadataCache.has(cacheKey)) {
    return subjectMetadataCache.get(cacheKey);
  }

  const absolutePath = path.join(EXAMS_DIR, school, subject, METADATA_FILE_NAME);
  let metadata;

  if (!fs.existsSync(absolutePath)) {
    metadata = defaultSubjectMetadata(subject);
  } else {
    const { data, relativePath } = readJsonFile(absolutePath);
    metadata = validateSubjectMetadataFile(data, relativePath);
  }

  subjectMetadataCache.set(cacheKey, metadata);
  return metadata;
}

/**
 * Builds schoolMetadata and subjectMetadata maps from discovered exam items.
 *
 * @param {ExamItem[]} items
 * @returns {{ schoolMetadata: Object.<string, SchoolMetadata>, subjectMetadata: Object.<string, SubjectMetadata> }}
 */
function collectMetadata(items) {
  const schools = new Set();
  const subjectsBySchool = new Map();

  for (const item of items) {
    schools.add(item.school);
    if (!subjectsBySchool.has(item.school)) {
      subjectsBySchool.set(item.school, new Set());
    }
    subjectsBySchool.get(item.school).add(item.subject);
  }

  const schoolMetadata = {};
  const subjectMetadata = {};

  for (const school of schools) {
    schoolMetadata[school] = loadSchoolMetadata(school);

    const subjects = subjectsBySchool.get(school) || new Set();
    for (const subject of subjects) {
      subjectMetadata[`${school}/${subject}`] = loadSubjectMetadata(school, subject);
    }
  }

  return { schoolMetadata, subjectMetadata };
}

/**
 * Recursively walks a directory in sorted order, invoking onFile for each file.
 *
 * @param {string} currentDir
 * @param {(absolutePath: string) => void} onFile
 */
function walkDirectory(currentDir, onFile) {
  if (!fs.existsSync(currentDir)) {
    return;
  }
  if (fs.lstatSync(currentDir).isSymbolicLink()) {
    throw new Error(`Symbolic links are not allowed in the exam archive: ${path.relative(REPO_ROOT, currentDir)}`);
  }

  const entries = sorted(fs.readdirSync(currentDir, { withFileTypes: true }).map((entry) => entry.name));

  for (const name of entries) {
    const absolutePath = path.join(currentDir, name);
    const stats = fs.lstatSync(absolutePath);
    if (stats.isSymbolicLink()) {
      throw new Error(`Symbolic links are not allowed in the exam archive: ${path.relative(REPO_ROOT, absolutePath)}`);
    }

    if (stats.isDirectory()) {
      walkDirectory(absolutePath, onFile);
      continue;
    }

    if (stats.isFile()) {
      onFile(absolutePath);
    }
  }
}

/**
 * Validates a PDF under exams/ and builds an ExamItem, or returns null for non-PDFs.
 *
 * Path rules:
 * - 3 segments: <school>/<subject>/<file>.pdf (coordinated subjects)
 * - 4 segments: <school>/<subject>/<professor>/<file>.pdf (non-coordinated)
 * - 4 segments: <school>/<subject>/verano/<file>.pdf (Verano, no professor)
 * - 5 segments: <school>/<subject>/verano/<professor>/<file>.pdf (Verano, with professor)
 *
 * Enforces slug patterns and isCoordinated consistency with folder depth.
 * Verano paths bypass the isCoordinated check — any subject may have Verano exams.
 *
 * @param {string} absoluteFilePath
 * @returns {ExamItem|null}
 * @throws {Error} On invalid path depth, slugs, metadata mismatch, or filename
 */
function validateAndBuildItem(absoluteFilePath) {
  if (!absoluteFilePath.toLowerCase().endsWith(".pdf")) {
    return null;
  }

  const sourceRelativePath = path.relative(EXAMS_DIR, absoluteFilePath).split(path.sep).join("/");
  const segments = sourceRelativePath.split("/");
  let school;
  let subject;
  let professor = null;
  let fileName;
  let isVerano = false;

  if (segments.length === 3) {
    // <school>/<subject>/<file>.pdf — coordinated
    [school, subject, fileName] = segments;
  } else if (segments.length === 4 && segments[2] === VERANO_FOLDER) {
    // <school>/<subject>/verano/<file>.pdf — Verano without professor
    [school, subject, , fileName] = segments;
    isVerano = true;
  } else if (segments.length === 4) {
    // <school>/<subject>/<professor>/<file>.pdf — non-coordinated
    [school, subject, professor, fileName] = segments;
  } else if (segments.length === 5 && segments[2] === VERANO_FOLDER) {
    // <school>/<subject>/verano/<professor>/<file>.pdf — Verano with professor
    [school, subject, , professor, fileName] = segments;
    isVerano = true;
  } else {
    throw new Error(
      `Invalid file path depth for ${sourceRelativePath}. Expected:
  <school>/<subject>/<file>.pdf
  <school>/<subject>/<professor>/<file>.pdf
  <school>/<subject>/verano/<file>.pdf
  <school>/<subject>/verano/<professor>/<file>.pdf`
    );
  }

  const examRelativePath = [
    school,
    subject,
    ...(isVerano ? [VERANO_FOLDER] : []),
    ...(professor ? [professor] : []),
    fileName
  ].join("/");
  const examPublicPath = `${EXAMS_BASE_URL}/${examRelativePath}`;

  if (!SCHOOL_PATTERN.test(school)) {
    throw new Error(`Invalid school folder '${school}' in ${sourceRelativePath}. Use lowercase snake_case only.`);
  }

  if (!SUBJECT_PATTERN.test(subject)) {
    throw new Error(`Invalid subject folder '${subject}' in ${sourceRelativePath}. Use lowercase snake_case only.`);
  }

  const subjectMetadata = loadSubjectMetadata(school, subject);

  if (isVerano) {
    // Verano exams bypass the isCoordinated check — professors choose their own material.
    if (professor && !PROFESSOR_PATTERN.test(professor)) {
      throw new Error(`Invalid professor folder '${professor}' in ${sourceRelativePath}. Use lowercase snake_case only.`);
    }
  } else if (professor) {
    if (!PROFESSOR_PATTERN.test(professor)) {
      throw new Error(`Invalid professor folder '${professor}' in ${sourceRelativePath}. Use lowercase snake_case only.`);
    }

    if (subjectMetadata.isCoordinated) {
      throw new Error(
        `Invalid professor subfolder in ${sourceRelativePath}. Subject '${school}/${subject}' is marked as isCoordinated=true.`
      );
    }
  } else if (!subjectMetadata.isCoordinated) {
    throw new Error(
      `Invalid file path for ${sourceRelativePath}. Subject '${school}/${subject}' is marked as isCoordinated=false and must store PDFs under <school>/<subject>/<professor>/ in exams/.`
    );
  }

  const parsedCode = parseFileCode(fileName);
  if (!parsedCode) {
    throw new Error(
      `Invalid filename '${fileName}' in ${sourceRelativePath}. Use PX_XS_XXXX_E, RP_XS_XXXX_E, or S_XS_XXXX_E with underscores only. Partial numbers must be positive integers without leading zeros (P1, P2, ...). Optional final _E is only for extraordinario.`
    );
  }

  if (isVerano && parsedCode.semester !== "V") {
    throw new Error(
      `Semester code mismatch in ${sourceRelativePath}. Files inside a 'verano/' folder must use semester code V (got '${parsedCode.semester}').`
    );
  }

  if (!isVerano && parsedCode.semester === "V") {
    throw new Error(
      `Semester code mismatch in ${sourceRelativePath}. Files with semester code V must be placed inside a 'verano/' subfolder.`
    );
  }

  return {
    path: examPublicPath,
    school,
    subject,
    professor,
    year: parsedCode.year,
    semester: parsedCode.semester,
    parcial: parsedCode.parcial,
    kind: parsedCode.kind,
    kindCode: parsedCode.kindCode,
    variant: parsedCode.variant,
    variation: parsedCode.variation,
    fileName
  };
}

/**
 * Scans exams/, validates all PDFs, sorts items, collects metadata, and writes .generated/index.json.
 *
 * @returns {number} Total number of indexed PDFs
 */
function generateIndex() {
  const items = [];

  walkDirectory(EXAMS_DIR, (absolutePath) => {
    const entry = validateAndBuildItem(absolutePath);
    if (entry) {
      items.push(entry);
    }
  });

  items.sort((a, b) => {
    return (
      a.school.localeCompare(b.school) ||
      a.subject.localeCompare(b.subject) ||
      (a.professor || "").localeCompare(b.professor || "") ||
      a.year.localeCompare(b.year) ||
      semesterSort(a, b) ||
      parcialSort(a, b) ||
      variantSort(a, b) ||
      a.kindCode.localeCompare(b.kindCode) ||
      a.fileName.localeCompare(b.fileName)
    );
  });

  const { schoolMetadata, subjectMetadata } = collectMetadata(items);

  const payload = {
    schoolMetadata,
    subjectMetadata,
    items
  };

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  return items.length;
}

const total = generateIndex();
console.log(`Generated .generated/index.json with ${total} PDF file(s).`);
