const fs = require("node:fs");
const path = require("node:path");

const METADATA_FILE_NAME = "metadata.json";

/**
 * @typedef {Object} SchoolMetadata
 * @property {string} properSpelling
 * @property {string} informationBlurb
 */

/**
 * @typedef {Object} SubjectMetadata
 * @property {string} properSpelling
 * @property {string} courseCode
 * @property {number} creditAmount
 * @property {boolean} isCoordinated
 * @property {boolean} isDefunct
 * @property {string} [successorCourseCode]
 */

/** @typedef {{ data: *, relativePath: string }} ReadJsonResult */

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
function readJsonFile(absolutePath, root) {
  const relativePath = path.relative(root, absolutePath).split(path.sep).join("/");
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

/** Creates metadata loaders scoped to one archive and repository root. */
function createArchiveMetadata({ archiveDir, root }) {
  const subjectMetadataCache = new Map();

  /** Loads school metadata from exams/<school>/metadata.json, or returns defaults. */
  function loadSchoolMetadata(school) {
    const absolutePath = path.join(archiveDir, school, METADATA_FILE_NAME);
    if (!fs.existsSync(absolutePath)) {
      return defaultSchoolMetadata(school);
    }

    const { data, relativePath } = readJsonFile(absolutePath, root);
    return validateSchoolMetadataFile(data, relativePath);
  }

  /** Loads subject metadata from exams/<school>/<subject>/metadata.json, with caching. */
  function loadSubjectMetadata(school, subject) {
    const cacheKey = `${school}/${subject}`;
    if (subjectMetadataCache.has(cacheKey)) {
      return subjectMetadataCache.get(cacheKey);
    }

    const absolutePath = path.join(archiveDir, school, subject, METADATA_FILE_NAME);
    let metadata;

    if (!fs.existsSync(absolutePath)) {
      metadata = defaultSubjectMetadata(subject);
    } else {
      const { data, relativePath } = readJsonFile(absolutePath, root);
      metadata = validateSubjectMetadataFile(data, relativePath);
    }

    subjectMetadataCache.set(cacheKey, metadata);
    return metadata;
  }

  /** Builds schoolMetadata and subjectMetadata maps from discovered exam items. */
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

  return { loadSubjectMetadata, collectMetadata };
}

module.exports = { createArchiveMetadata };
