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

const fs = require("node:fs");
const path = require("node:path");
const { parseFileCode, variantSort, semesterSort, parcialSort } = require("./archive-filenames");
const { createArchiveMetadata } = require("./archive-metadata");

const REPO_ROOT = path.resolve(__dirname, "..");
const EXAMS_DIR = process.env.EXAMS_DIR ? path.resolve(process.env.EXAMS_DIR) : path.join(REPO_ROOT, "exams");
const EXAMS_BASE_URL = "exams";
const OUTPUT_FILE = path.join(REPO_ROOT, ".generated/index.json");

const SUBJECT_PATTERN = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
const SCHOOL_PATTERN = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
const PROFESSOR_PATTERN = /^[a-z0-9]+(?:_[a-z0-9]+)*$/;
const VERANO_FOLDER = "verano";

function sorted(array) {
  return array.slice().sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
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
function validateAndBuildItem(absoluteFilePath, metadata) {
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

  const subjectMetadata = metadata.loadSubjectMetadata(school, subject);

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
  const metadata = createArchiveMetadata({ archiveDir: EXAMS_DIR, root: REPO_ROOT });

  walkDirectory(EXAMS_DIR, (absolutePath) => {
    const entry = validateAndBuildItem(absolutePath, metadata);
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

  const { schoolMetadata, subjectMetadata } = metadata.collectMetadata(items);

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
