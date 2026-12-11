/** Filename parsing and ordering rules for archived exam PDFs. */

/**
 * @typedef {"enunciado" | "solution"} ExamKind
 * @typedef {"regular" | "extraordinario" | "suficiencia"} ExamVariant
 * @typedef {"IS" | "IIS" | "V"} SemesterCode
 * @typedef {Object} ParsedFileCode
 * @property {string} parcial
 * @property {SemesterCode} semester
 * @property {string} year
 * @property {string} kindCode
 * @property {ExamKind} kind
 * @property {ExamVariant} variant
 * @property {string|null} variation
 */

const REGULAR_CODE_PATTERN = /^(P([1-9][0-9]*)|RP)_(IS|IIS|V)_([0-9]{4})_([ES])(?:_(E))?(?:_(V[0-9]+))?$/i;
const SUFICIENCIA_CODE_PATTERN = /^S_(IS|IIS|V)_([0-9]{4})_([ES])(?:_(V[0-9]+))?$/i;
const SEMESTER_ORDER = { IS: 1, IIS: 2, V: 3 };
const VARIANT_ORDER = { regular: 0, extraordinario: 1, suficiencia: 2 };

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

module.exports = { parseFileCode, variantSort, semesterSort, parcialSort };
