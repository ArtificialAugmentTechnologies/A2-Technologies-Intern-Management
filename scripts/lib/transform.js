// =====================================================================
// MongoDB document -> Prisma create input.
//
// Shared by migrate-mongodb-to-postgresql.js (to insert) and
// verify-migration.js (to compare what SHOULD be in PostgreSQL with what IS).
//
// Rules:
//  * Every original ObjectId (documents AND embedded sub-documents) is kept
//    as the 24-char hex primary key.
//  * Values are type-checked, never coerced silently. A value of the wrong
//    type makes the whole document FAIL with a reason (it is reported, not
//    skipped).
//  * Fields not defined in the Mongoose schema are preserved in `legacy`
//    (Extended JSON, so ObjectIds/Dates keep their type).
//  * A user reference to a user that does not exist is stored as NULL and
//    the original ObjectId is kept in legacy.orphanedRefs.
//  * Array order is kept in `position` columns.
//  * A field that is MISSING in MongoDB is left undefined so PostgreSQL
//    applies the same default Mongoose applied on read; every such case is
//    counted in `notes` for the report.
// =====================================================================
const { mongodb, EJSON } = require("./context");

class TransformError extends Error {}

const OBJECT_ID_HEX = /^[a-f0-9]{24}$/i;

const isObjectId = (v) => v instanceof mongodb.ObjectId || v?._bsontype === "ObjectId";
const typeName = (v) =>
  v === null ? "null" : Array.isArray(v) ? "array" : v instanceof Date ? "date" : v?._bsontype || typeof v;

const has = (obj, key) => obj != null && Object.prototype.hasOwnProperty.call(obj, key);

// Context collects notes about defaults/orphans for the report.
const makeCtx = (collection, id) => ({ collection, id, notes: [] });
const note = (ctx, message) => ctx.notes.push(message);

const fail = (ctx, path, message) => {
  throw new TransformError(`${path}: ${message}`);
};

// ---------- scalar readers (return undefined when the key is missing) ----

const readOid = (ctx, obj, key, path, { required = false } = {}) => {
  if (!has(obj, key) || obj[key] === undefined) {
    if (required) fail(ctx, path, "required ObjectId is missing");
    return undefined;
  }
  const v = obj[key];
  if (v === null) {
    if (required) fail(ctx, path, "required ObjectId is null");
    return null;
  }
  if (isObjectId(v)) return v.toHexString();
  if (typeof v === "string" && OBJECT_ID_HEX.test(v)) {
    note(ctx, `${path} stored as string ObjectId (kept as-is)`);
    return v.toLowerCase();
  }
  return fail(ctx, path, `expected ObjectId, got ${typeName(v)}`);
};

const readStr = (ctx, obj, key, path, { required = false } = {}) => {
  if (!has(obj, key) || obj[key] === undefined) {
    if (required) fail(ctx, path, "required string is missing");
    return undefined;
  }
  const v = obj[key];
  if (v === null) {
    if (required) fail(ctx, path, "required string is null");
    return null;
  }
  if (typeof v === "string") return v;
  return fail(ctx, path, `expected string, got ${typeName(v)}`);
};

const readNum = (ctx, obj, key, path, { required = false } = {}) => {
  if (!has(obj, key) || obj[key] === undefined) {
    if (required) fail(ctx, path, "required number is missing");
    return undefined;
  }
  const v = obj[key];
  if (v === null) {
    if (required) fail(ctx, path, "required number is null");
    return null;
  }
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (v?._bsontype === "Long" || v?._bsontype === "Int32" || v?._bsontype === "Double") {
    const n = Number(v.valueOf());
    if (Number.isSafeInteger(n) || Number.isFinite(n)) return n;
  }
  return fail(ctx, path, `expected finite number, got ${typeName(v)}`);
};

const readDate = (ctx, obj, key, path, { required = false } = {}) => {
  if (!has(obj, key) || obj[key] === undefined) {
    if (required) fail(ctx, path, "required date is missing");
    return undefined;
  }
  const v = obj[key];
  if (v === null) {
    if (required) fail(ctx, path, "required date is null");
    return null;
  }
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v;
  return fail(ctx, path, `expected date, got ${typeName(v)}`);
};

const readBool = (ctx, obj, key, path) => {
  if (!has(obj, key) || obj[key] === undefined) return undefined;
  const v = obj[key];
  if (v === null) return fail(ctx, path, "boolean is null (column is NOT NULL)");
  if (typeof v === "boolean") return v;
  return fail(ctx, path, `expected boolean, got ${typeName(v)}`);
};

const readStrArray = (ctx, obj, key, path) => {
  if (!has(obj, key) || obj[key] === undefined || obj[key] === null) {
    return undefined; // Mongoose array default []
  }
  const v = obj[key];
  if (!Array.isArray(v)) return fail(ctx, path, `expected array of strings, got ${typeName(v)}`);
  v.forEach((item, i) => {
    if (typeof item !== "string") fail(ctx, `${path}[${i}]`, `expected string, got ${typeName(item)}`);
  });
  return [...v];
};

const readArray = (ctx, obj, key, path) => {
  if (!has(obj, key) || obj[key] === undefined || obj[key] === null) return [];
  const v = obj[key];
  if (!Array.isArray(v)) return fail(ctx, path, `expected array, got ${typeName(v)}`);
  return v;
};

const readObject = (ctx, obj, key, path) => {
  if (!has(obj, key) || obj[key] === undefined || obj[key] === null) return {};
  const v = obj[key];
  if (typeof v !== "object" || Array.isArray(v) || v instanceof Date || v._bsontype) {
    return fail(ctx, path, `expected embedded object, got ${typeName(v)}`);
  }
  return v;
};

// ---------- helpers -------------------------------------------------------

// Fields not in `known` -> Extended JSON (relaxed) so types survive in JSONB.
const extraFields = (obj, known) => {
  const extra = {};
  for (const key of Object.keys(obj || {})) {
    if (!known.includes(key)) extra[key] = obj[key];
  }
  return Object.keys(extra).length ? EJSON.serialize(extra, { relaxed: true }) : null;
};

const mergeLegacy = (...parts) => {
  const merged = {};
  for (const part of parts) {
    if (!part) continue;
    for (const [k, v] of Object.entries(part)) {
      if (v === undefined) continue;
      if (merged[k] && typeof merged[k] === "object" && typeof v === "object" && !Array.isArray(v)) {
        merged[k] = { ...merged[k], ...v };
      } else {
        merged[k] = v;
      }
    }
  }
  return Object.keys(merged).length ? merged : undefined;
};

const subId = (ctx, sub, path) => {
  const id = readOid(ctx, sub, "_id", `${path}._id`);
  if (id) return id;
  // Mongoose always gives sub-documents an _id; a missing one gets a fresh,
  // ObjectId-shaped id so the row can exist. Reported in notes.
  const generated = new mongodb.ObjectId().toHexString();
  note(ctx, `${path}._id missing - generated ${generated}`);
  return generated;
};

const ensureObject = (ctx, value, path) => {
  if (value === null || typeof value !== "object" || Array.isArray(value) || value instanceof Date || value._bsontype) {
    fail(ctx, path, `expected embedded document, got ${typeName(value)}`);
  }
  return value;
};

const noteDefault = (ctx, path, value, defaultLabel) => {
  if (value === undefined) note(ctx, `default:${path}=${defaultLabel}`);
};

// Created/updated timestamps: Mongoose timestamps:true always set them.
// If missing, derive createdAt from the ObjectId (its embedded creation time).
const readTimestamps = (ctx, doc, path, objectIdHex, fallback = {}) => {
  let createdAt = readDate(ctx, doc, "createdAt", `${path}.createdAt`);
  let updatedAt = readDate(ctx, doc, "updatedAt", `${path}.updatedAt`);
  if (createdAt == null) {
    createdAt = fallback.createdAt || new Date(parseInt(objectIdHex.slice(0, 8), 16) * 1000);
    note(ctx, `${path}.createdAt missing - derived from ${fallback.createdAt ? "parent" : "ObjectId timestamp"}`);
  }
  if (updatedAt == null) {
    updatedAt = fallback.updatedAt || createdAt;
    note(ctx, `${path}.updatedAt missing - set to ${fallback.updatedAt ? "parent updatedAt" : "createdAt"}`);
  }
  return { createdAt, updatedAt };
};

// A user reference: null + legacy.orphanedRefs when the user does not exist.
const userRef = (ctx, value, key, userIds, orphaned) => {
  if (value === undefined || value === null) return value;
  if (userIds.has(value)) return value;
  orphaned[key] = value;
  note(ctx, `orphaned reference ${key}=${value} (user does not exist) - stored as NULL, original id kept in legacy.orphanedRefs`);
  return null;
};

const orphanLegacy = (orphaned) => (Object.keys(orphaned).length ? { orphanedRefs: orphaned } : undefined);

// ---------- USERS ----------------------------------------------------------

const USER_KNOWN = ["_id", "fullName", "email", "role", "password", "personalDetails", "internshipDetails", "educationDetails", "skills", "documents", "isActive", "createdAt", "updatedAt"];
const PERSONAL_KNOWN = ["profilePhoto", "internId", "dateOfBirth", "gender", "phone", "personalEmail", "address"];
const INTERNSHIP_KNOWN = ["internshipId", "department", "internshipRole", "internshipType", "joiningDate", "endDate", "duration", "reportingManager", "mentorName", "status"];
const EDUCATION_KNOWN = ["collegeName", "degree", "department", "currentYear", "currentSemester", "graduationYear", "cgpa", "collegeEmail"];
const SKILLS_KNOWN = ["programmingLanguages", "frameworks", "databases", "toolsAndTechnologies", "softSkills"];
const DOCUMENT_KNOWN = ["_id", "documentName", "category", "fileName", "fileUrl", "publicId", "fileType", "fileSize", "uploadedAt", "verificationStatus", "verifiedBy", "remarks"];

const transformUser = (doc, { userIds }) => {
  const id = readOid({ notes: [] }, doc, "_id", "_id", { required: true });
  const ctx = makeCtx("users", id);
  const p = "users";

  const personal = readObject(ctx, doc, "personalDetails", `${p}.personalDetails`);
  const internship = readObject(ctx, doc, "internshipDetails", `${p}.internshipDetails`);
  const education = readObject(ctx, doc, "educationDetails", `${p}.educationDetails`);
  const skills = readObject(ctx, doc, "skills", `${p}.skills`);

  const unmappedNested = {};
  for (const [name, obj, known] of [
    ["personalDetails", personal, PERSONAL_KNOWN],
    ["internshipDetails", internship, INTERNSHIP_KNOWN],
    ["educationDetails", education, EDUCATION_KNOWN],
    ["skills", skills, SKILLS_KNOWN],
  ]) {
    const extra = extraFields(obj, known);
    if (extra) {
      unmappedNested[name] = extra;
      note(ctx, `unmapped fields in ${name}: ${Object.keys(extra).join(", ")} (kept in legacy.unmappedNested)`);
    }
  }

  const password = readStr(ctx, doc, "password", `${p}.password`);
  if (password) {
    // bcrypt hashes are copied byte-for-byte, never re-hashed.
    if (!/^\$2[abxy]?\$\d{2}\$[./A-Za-z0-9]{53}$/.test(password)) {
      note(ctx, "password field present but is not a bcrypt hash - copied verbatim");
    }
  }

  const orphaned = {};
  const documents = readArray(ctx, doc, "documents", `${p}.documents`).map((raw, position) => {
    const dp = `${p}.documents[${position}]`;
    const d = ensureObject(ctx, raw, dp);
    const docOrphans = {};
    const verifiedBy = userRef(ctx, readOid(ctx, d, "verifiedBy", `${dp}.verifiedBy`), "verifiedBy", userIds, docOrphans);
    const row = {
      id: subId(ctx, d, dp),
      position,
      documentName: readStr(ctx, d, "documentName", `${dp}.documentName`, { required: true }),
      category: readStr(ctx, d, "category", `${dp}.category`, { required: true }),
      fileName: readStr(ctx, d, "fileName", `${dp}.fileName`),
      fileUrl: readStr(ctx, d, "fileUrl", `${dp}.fileUrl`, { required: true }),
      publicId: readStr(ctx, d, "publicId", `${dp}.publicId`),
      fileType: readStr(ctx, d, "fileType", `${dp}.fileType`),
      fileSize: readNum(ctx, d, "fileSize", `${dp}.fileSize`),
      uploadedAt: readDate(ctx, d, "uploadedAt", `${dp}.uploadedAt`) ?? undefined,
      verificationStatus: readStr(ctx, d, "verificationStatus", `${dp}.verificationStatus`) ?? undefined,
      verifiedById: verifiedBy,
      remarks: readStr(ctx, d, "remarks", `${dp}.remarks`),
      legacy: mergeLegacy(extraFields(d, DOCUMENT_KNOWN), orphanLegacy(docOrphans)),
    };
    noteDefault(ctx, "documents.uploadedAt", row.uploadedAt, "now()");
    noteDefault(ctx, "documents.verificationStatus", row.verificationStatus, "Uploaded");
    return row;
  });

  const data = {
    id,
    fullName: readStr(ctx, doc, "fullName", `${p}.fullName`, { required: true }),
    email: readStr(ctx, doc, "email", `${p}.email`, { required: true }),
    role: readStr(ctx, doc, "role", `${p}.role`) ?? undefined,
    password,

    profilePhoto: readStr(ctx, personal, "profilePhoto", `${p}.personalDetails.profilePhoto`),
    internId: readStr(ctx, personal, "internId", `${p}.personalDetails.internId`),
    dateOfBirth: readDate(ctx, personal, "dateOfBirth", `${p}.personalDetails.dateOfBirth`),
    gender: readStr(ctx, personal, "gender", `${p}.personalDetails.gender`),
    phone: readStr(ctx, personal, "phone", `${p}.personalDetails.phone`),
    personalEmail: readStr(ctx, personal, "personalEmail", `${p}.personalDetails.personalEmail`),
    address: readStr(ctx, personal, "address", `${p}.personalDetails.address`),

    internshipId: readStr(ctx, internship, "internshipId", `${p}.internshipDetails.internshipId`),
    internshipDepartment: readStr(ctx, internship, "department", `${p}.internshipDetails.department`),
    internshipRole: readStr(ctx, internship, "internshipRole", `${p}.internshipDetails.internshipRole`),
    internshipType: readStr(ctx, internship, "internshipType", `${p}.internshipDetails.internshipType`),
    joiningDate: readDate(ctx, internship, "joiningDate", `${p}.internshipDetails.joiningDate`),
    internshipEndDate: readDate(ctx, internship, "endDate", `${p}.internshipDetails.endDate`),
    internshipDuration: readStr(ctx, internship, "duration", `${p}.internshipDetails.duration`),
    reportingManager: readStr(ctx, internship, "reportingManager", `${p}.internshipDetails.reportingManager`),
    mentorName: readStr(ctx, internship, "mentorName", `${p}.internshipDetails.mentorName`),
    internshipStatus: readStr(ctx, internship, "status", `${p}.internshipDetails.status`),

    collegeName: readStr(ctx, education, "collegeName", `${p}.educationDetails.collegeName`),
    degree: readStr(ctx, education, "degree", `${p}.educationDetails.degree`),
    educationDepartment: readStr(ctx, education, "department", `${p}.educationDetails.department`),
    currentYear: readStr(ctx, education, "currentYear", `${p}.educationDetails.currentYear`),
    currentSemester: readStr(ctx, education, "currentSemester", `${p}.educationDetails.currentSemester`),
    graduationYear: readNum(ctx, education, "graduationYear", `${p}.educationDetails.graduationYear`),
    cgpa: readNum(ctx, education, "cgpa", `${p}.educationDetails.cgpa`),
    collegeEmail: readStr(ctx, education, "collegeEmail", `${p}.educationDetails.collegeEmail`),

    programmingLanguages: readStrArray(ctx, skills, "programmingLanguages", `${p}.skills.programmingLanguages`),
    frameworks: readStrArray(ctx, skills, "frameworks", `${p}.skills.frameworks`),
    databases: readStrArray(ctx, skills, "databases", `${p}.skills.databases`),
    toolsAndTechnologies: readStrArray(ctx, skills, "toolsAndTechnologies", `${p}.skills.toolsAndTechnologies`),
    softSkills: readStrArray(ctx, skills, "softSkills", `${p}.skills.softSkills`),

    isActive: readBool(ctx, doc, "isActive", `${p}.isActive`),
    ...readTimestamps(ctx, doc, p, id),
    legacy: mergeLegacy(
      extraFields(doc, USER_KNOWN),
      Object.keys(unmappedNested).length ? { unmappedNested } : undefined,
    ),
  };

  noteDefault(ctx, "users.role", data.role, "intern");
  noteDefault(ctx, "users.isActive", data.isActive, "true (Mongoose default)");
  if (data.email && data.email !== data.email.trim().toLowerCase()) {
    note(ctx, "email is not lowercase/trimmed in source - copied verbatim");
  }

  return {
    id,
    ctx,
    data: { ...data, documents: documents.length ? { create: documents } : undefined },
    childCounts: { user_documents: documents.length },
  };
};

// ---------- ATTENDANCE -----------------------------------------------------

const ATTENDANCE_KNOWN = ["_id", "internId", "attendanceDate", "status", "markedAt", "createdAt", "updatedAt"];

const transformAttendance = (doc, { userIds }) => {
  const id = readOid({ notes: [] }, doc, "_id", "_id", { required: true });
  const ctx = makeCtx("attendances", id);
  const p = "attendances";
  const orphaned = {};
  const internId = userRef(ctx, readOid(ctx, doc, "internId", `${p}.internId`, { required: true }), "internId", userIds, orphaned);
  const data = {
    id,
    internId,
    attendanceDate: readStr(ctx, doc, "attendanceDate", `${p}.attendanceDate`, { required: true }),
    status: readStr(ctx, doc, "status", `${p}.status`) ?? undefined,
    markedAt: readDate(ctx, doc, "markedAt", `${p}.markedAt`),
    ...readTimestamps(ctx, doc, p, id),
    legacy: mergeLegacy(extraFields(doc, ATTENDANCE_KNOWN), orphanLegacy(orphaned)),
  };
  noteDefault(ctx, "attendances.status", data.status, "Absent");
  return { id, ctx, data, childCounts: {} };
};

const SESSION_KNOWN = ["_id", "otpHash", "expiresAt", "generatedBy", "status", "generatedAt", "createdAt", "updatedAt"];

const transformAttendanceSession = (doc, { userIds }) => {
  const id = readOid({ notes: [] }, doc, "_id", "_id", { required: true });
  const ctx = makeCtx("attendancesessions", id);
  const p = "attendancesessions";
  const orphaned = {};
  const generatedById = userRef(ctx, readOid(ctx, doc, "generatedBy", `${p}.generatedBy`, { required: true }), "generatedBy", userIds, orphaned);
  const data = {
    id,
    otpHash: readStr(ctx, doc, "otpHash", `${p}.otpHash`, { required: true }),
    expiresAt: readDate(ctx, doc, "expiresAt", `${p}.expiresAt`, { required: true }),
    generatedById,
    status: readStr(ctx, doc, "status", `${p}.status`) ?? undefined,
    generatedAt: readDate(ctx, doc, "generatedAt", `${p}.generatedAt`) ?? undefined,
    ...readTimestamps(ctx, doc, p, id),
    legacy: mergeLegacy(extraFields(doc, SESSION_KNOWN), orphanLegacy(orphaned)),
  };
  noteDefault(ctx, "attendancesessions.status", data.status, "Active");
  noteDefault(ctx, "attendancesessions.generatedAt", data.generatedAt, "now()");
  return { id, ctx, data, childCounts: {} };
};

// ---------- COURSES / SPRINTS / LESSONS ------------------------------------

const COURSE_KNOWN = ["_id", "title", "description", "category", "duration", "level", "type", "totalSprints", "status", "icon", "gradient", "accent", "createdAt", "updatedAt"];

const transformCourse = (doc) => {
  const id = readOid({ notes: [] }, doc, "_id", "_id", { required: true });
  const ctx = makeCtx("courses", id);
  const p = "courses";
  const data = {
    id,
    title: readStr(ctx, doc, "title", `${p}.title`, { required: true }),
    description: readStr(ctx, doc, "description", `${p}.description`, { required: true }),
    category: readStr(ctx, doc, "category", `${p}.category`, { required: true }),
    duration: readNum(ctx, doc, "duration", `${p}.duration`, { required: true }),
    level: readStr(ctx, doc, "level", `${p}.level`, { required: true }),
    type: readStr(ctx, doc, "type", `${p}.type`, { required: true }),
    totalSprints: readNum(ctx, doc, "totalSprints", `${p}.totalSprints`) ?? undefined,
    status: readStr(ctx, doc, "status", `${p}.status`) ?? undefined,
    icon: readStr(ctx, doc, "icon", `${p}.icon`),
    gradient: readStr(ctx, doc, "gradient", `${p}.gradient`),
    accent: readStr(ctx, doc, "accent", `${p}.accent`),
    ...readTimestamps(ctx, doc, p, id),
    legacy: mergeLegacy(extraFields(doc, COURSE_KNOWN)),
  };
  noteDefault(ctx, "courses.totalSprints", data.totalSprints, "1");
  noteDefault(ctx, "courses.status", data.status, "Active");
  return { id, ctx, data, childCounts: {} };
};

const SPRINT_KNOWN = ["_id", "courseId", "sprintNumber", "title", "description", "startDate", "endDate", "createdAt", "updatedAt"];

const transformSprint = (doc, { courseIds }) => {
  const id = readOid({ notes: [] }, doc, "_id", "_id", { required: true });
  const ctx = makeCtx("sprints", id);
  const p = "sprints";
  const courseId = readOid(ctx, doc, "courseId", `${p}.courseId`, { required: true });
  if (!courseIds.has(courseId)) fail(ctx, `${p}.courseId`, `references course ${courseId} which does not exist`);
  const data = {
    id,
    courseId,
    sprintNumber: readNum(ctx, doc, "sprintNumber", `${p}.sprintNumber`, { required: true }),
    title: readStr(ctx, doc, "title", `${p}.title`, { required: true }),
    description: readStr(ctx, doc, "description", `${p}.description`),
    startDate: readDate(ctx, doc, "startDate", `${p}.startDate`),
    endDate: readDate(ctx, doc, "endDate", `${p}.endDate`),
    ...readTimestamps(ctx, doc, p, id),
    legacy: mergeLegacy(extraFields(doc, SPRINT_KNOWN)),
  };
  return { id, ctx, data, childCounts: {} };
};

const LESSON_KNOWN = ["_id", "courseId", "sprintId", "day", "title", "duration", "topics", "videoUrl", "documentationUrl", "createdAt", "updatedAt"];

const transformLesson = (doc, { courseIds, sprintIds }) => {
  const id = readOid({ notes: [] }, doc, "_id", "_id", { required: true });
  const ctx = makeCtx("lessons", id);
  const p = "lessons";
  const courseId = readOid(ctx, doc, "courseId", `${p}.courseId`, { required: true });
  const sprintId = readOid(ctx, doc, "sprintId", `${p}.sprintId`, { required: true });
  if (!courseIds.has(courseId)) fail(ctx, `${p}.courseId`, `references course ${courseId} which does not exist`);
  if (!sprintIds.has(sprintId)) fail(ctx, `${p}.sprintId`, `references sprint ${sprintId} which does not exist`);
  const data = {
    id,
    courseId,
    sprintId,
    day: readNum(ctx, doc, "day", `${p}.day`, { required: true }),
    title: readStr(ctx, doc, "title", `${p}.title`, { required: true }),
    duration: readStr(ctx, doc, "duration", `${p}.duration`, { required: true }),
    topics: readStrArray(ctx, doc, "topics", `${p}.topics`),
    videoUrl: readStr(ctx, doc, "videoUrl", `${p}.videoUrl`),
    documentationUrl: readStr(ctx, doc, "documentationUrl", `${p}.documentationUrl`),
    ...readTimestamps(ctx, doc, p, id),
    legacy: mergeLegacy(extraFields(doc, LESSON_KNOWN)),
  };
  return { id, ctx, data, childCounts: {} };
};

// Membership arrays (internIds) -> join rows. Orphans/duplicates are kept in
// the parent's legacy JSON because a join row cannot reference a missing user.
const memberRows = (ctx, ids, path, userIds) => {
  const rows = [];
  const seen = new Set();
  const orphans = [];
  const duplicates = [];
  ids.forEach((raw, i) => {
    const holder = { v: raw };
    const id = readOid(ctx, holder, "v", `${path}[${i}]`, { required: true });
    if (!userIds.has(id)) {
      orphans.push(id);
      note(ctx, `orphaned reference ${path}[${i}]=${id} (user does not exist) - kept in legacy.orphanedRefs`);
      return;
    }
    if (seen.has(id)) {
      duplicates.push(id);
      note(ctx, `duplicate ${path} entry ${id} - kept in legacy.duplicateRefs`);
      return;
    }
    seen.add(id);
    rows.push({ internId: id, position: rows.length });
  });
  return { rows, orphans, duplicates };
};

// ---------- LEARNING ASSIGNMENTS -------------------------------------------

const LA_KNOWN = ["_id", "courseName", "description", "startDate", "endDate", "totalDays", "assignmentType", "internIds", "assignedBy", "tasks", "createdAt", "updatedAt"];
const LT_KNOWN = ["_id", "dayNumber", "title", "description", "learningObjectives", "topics", "resources", "duration", "submissions"];
const LR_KNOWN = ["_id", "title", "originalName", "fileName", "fileUrl", "publicId", "fileType", "fileSize"];
const LS_KNOWN = ["_id", "internId", "repositoryUrl", "status", "adminFeedback", "score", "submittedAt", "reviewedAt", "reviewedBy", "attempts"];
const LAT_KNOWN = ["_id", "repositoryUrl", "submittedAt"];

const transformLearningAssignment = (doc, { userIds }) => {
  const id = readOid({ notes: [] }, doc, "_id", "_id", { required: true });
  const ctx = makeCtx("learningassignments", id);
  const p = "learningassignments";
  const counts = { learning_assignment_interns: 0, learning_tasks: 0, learning_task_resources: 0, learning_submissions: 0, learning_submission_attempts: 0 };

  const orphaned = {};
  const assignedById = userRef(ctx, readOid(ctx, doc, "assignedBy", `${p}.assignedBy`, { required: true }), "assignedBy", userIds, orphaned);
  const members = memberRows(ctx, readArray(ctx, doc, "internIds", `${p}.internIds`), `${p}.internIds`, userIds);
  counts.learning_assignment_interns = members.rows.length;

  const tasks = readArray(ctx, doc, "tasks", `${p}.tasks`).map((raw, tPos) => {
    const tp = `${p}.tasks[${tPos}]`;
    const t = ensureObject(ctx, raw, tp);
    counts.learning_tasks++;

    const resources = readArray(ctx, t, "resources", `${tp}.resources`).map((rawR, rPos) => {
      const rp = `${tp}.resources[${rPos}]`;
      const r = ensureObject(ctx, rawR, rp);
      counts.learning_task_resources++;
      return {
        id: subId(ctx, r, rp),
        position: rPos,
        title: readStr(ctx, r, "title", `${rp}.title`) ?? undefined,
        originalName: readStr(ctx, r, "originalName", `${rp}.originalName`) ?? undefined,
        fileName: readStr(ctx, r, "fileName", `${rp}.fileName`) ?? undefined,
        fileUrl: readStr(ctx, r, "fileUrl", `${rp}.fileUrl`) ?? undefined,
        publicId: readStr(ctx, r, "publicId", `${rp}.publicId`) ?? undefined,
        fileType: readStr(ctx, r, "fileType", `${rp}.fileType`) ?? undefined,
        fileSize: readNum(ctx, r, "fileSize", `${rp}.fileSize`) ?? undefined,
        legacy: mergeLegacy(extraFields(r, LR_KNOWN)),
      };
    });

    const submissions = readArray(ctx, t, "submissions", `${tp}.submissions`).map((rawS, sPos) => {
      const sp = `${tp}.submissions[${sPos}]`;
      const s = ensureObject(ctx, rawS, sp);
      counts.learning_submissions++;
      const subOrphans = {};
      const internId = userRef(ctx, readOid(ctx, s, "internId", `${sp}.internId`, { required: true }), "internId", userIds, subOrphans);
      const reviewedById = userRef(ctx, readOid(ctx, s, "reviewedBy", `${sp}.reviewedBy`), "reviewedBy", userIds, subOrphans);

      const attempts = readArray(ctx, s, "attempts", `${sp}.attempts`).map((rawA, aPos) => {
        const ap = `${sp}.attempts[${aPos}]`;
        const a = ensureObject(ctx, rawA, ap);
        counts.learning_submission_attempts++;
        const submittedAt = readDate(ctx, a, "submittedAt", `${ap}.submittedAt`);
        noteDefault(ctx, "attempts.submittedAt", submittedAt, "now()");
        return {
          id: subId(ctx, a, ap),
          position: aPos,
          repositoryUrl: readStr(ctx, a, "repositoryUrl", `${ap}.repositoryUrl`, { required: true }),
          submittedAt,
          legacy: mergeLegacy(extraFields(a, LAT_KNOWN)),
        };
      });

      return {
        id: subId(ctx, s, sp),
        position: sPos,
        internId,
        repositoryUrl: readStr(ctx, s, "repositoryUrl", `${sp}.repositoryUrl`) ?? undefined,
        status: readStr(ctx, s, "status", `${sp}.status`) ?? undefined,
        adminFeedback: readStr(ctx, s, "adminFeedback", `${sp}.adminFeedback`) ?? undefined,
        score: readNum(ctx, s, "score", `${sp}.score`),
        submittedAt: readDate(ctx, s, "submittedAt", `${sp}.submittedAt`),
        reviewedAt: readDate(ctx, s, "reviewedAt", `${sp}.reviewedAt`),
        reviewedById,
        legacy: mergeLegacy(extraFields(s, LS_KNOWN), orphanLegacy(subOrphans)),
        attempts: attempts.length ? { create: attempts } : undefined,
      };
    });

    return {
      id: subId(ctx, t, tp),
      position: tPos,
      dayNumber: readNum(ctx, t, "dayNumber", `${tp}.dayNumber`, { required: true }),
      title: readStr(ctx, t, "title", `${tp}.title`, { required: true }),
      description: readStr(ctx, t, "description", `${tp}.description`) ?? undefined,
      learningObjectives: readStrArray(ctx, t, "learningObjectives", `${tp}.learningObjectives`),
      topics: readStrArray(ctx, t, "topics", `${tp}.topics`),
      duration: readStr(ctx, t, "duration", `${tp}.duration`) ?? undefined,
      legacy: mergeLegacy(extraFields(t, LT_KNOWN)),
      resources: resources.length ? { create: resources } : undefined,
      submissions: submissions.length ? { create: submissions } : undefined,
    };
  });

  if (members.orphans.length) orphaned.internIds = members.orphans;

  const data = {
    id,
    courseName: readStr(ctx, doc, "courseName", `${p}.courseName`, { required: true }),
    description: readStr(ctx, doc, "description", `${p}.description`) ?? undefined,
    startDate: readDate(ctx, doc, "startDate", `${p}.startDate`, { required: true }),
    endDate: readDate(ctx, doc, "endDate", `${p}.endDate`, { required: true }),
    totalDays: readNum(ctx, doc, "totalDays", `${p}.totalDays`, { required: true }),
    assignmentType: readStr(ctx, doc, "assignmentType", `${p}.assignmentType`, { required: true }),
    assignedById,
    ...readTimestamps(ctx, doc, p, id),
    legacy: mergeLegacy(
      extraFields(doc, LA_KNOWN),
      orphanLegacy(orphaned),
      members.duplicates.length ? { duplicateRefs: { internIds: members.duplicates } } : undefined,
    ),
    interns: members.rows.length ? { create: members.rows } : undefined,
    tasks: tasks.length ? { create: tasks } : undefined,
  };

  return { id, ctx, data, childCounts: counts };
};

// ---------- PROJECTS -------------------------------------------------------

const PROJECT_KNOWN = ["_id", "projectName", "description", "internIds", "startDate", "endDate", "technologies", "projectType", "tasks", "status", "createdBy", "createdAt", "updatedAt"];
const PTASK_KNOWN = ["_id", "title", "description", "status", "repositoryUrl", "submittedAt", "reviewedAt", "assignedTo", "reviewedBy", "adminFeedback", "score", "submissionHistory", "createdAt", "updatedAt"];
const PHIST_KNOWN = ["_id", "attempt", "repositoryUrl", "submittedAt", "reviewedAt", "feedback", "status", "score"];

const transformProject = (doc, { userIds }) => {
  const id = readOid({ notes: [] }, doc, "_id", "_id", { required: true });
  const ctx = makeCtx("projects", id);
  const p = "projects";
  const counts = { project_interns: 0, project_tasks: 0, project_task_submissions: 0 };

  const orphaned = {};
  const createdById = userRef(ctx, readOid(ctx, doc, "createdBy", `${p}.createdBy`, { required: true }), "createdBy", userIds, orphaned);
  const members = memberRows(ctx, readArray(ctx, doc, "internIds", `${p}.internIds`), `${p}.internIds`, userIds);
  counts.project_interns = members.rows.length;
  if (members.orphans.length) orphaned.internIds = members.orphans;

  const timestamps = readTimestamps(ctx, doc, p, id);

  const tasks = readArray(ctx, doc, "tasks", `${p}.tasks`).map((raw, tPos) => {
    const tp = `${p}.tasks[${tPos}]`;
    const t = ensureObject(ctx, raw, tp);
    counts.project_tasks++;
    const taskOrphans = {};
    const taskId = subId(ctx, t, tp);
    const assignedToId = userRef(ctx, readOid(ctx, t, "assignedTo", `${tp}.assignedTo`, { required: true }), "assignedTo", userIds, taskOrphans);
    const reviewedById = userRef(ctx, readOid(ctx, t, "reviewedBy", `${tp}.reviewedBy`), "reviewedBy", userIds, taskOrphans);

    const history = readArray(ctx, t, "submissionHistory", `${tp}.submissionHistory`).map((rawH, hPos) => {
      const hp = `${tp}.submissionHistory[${hPos}]`;
      const h = ensureObject(ctx, rawH, hp);
      counts.project_task_submissions++;
      return {
        id: subId(ctx, h, hp),
        position: hPos,
        attempt: readNum(ctx, h, "attempt", `${hp}.attempt`, { required: true }),
        repositoryUrl: readStr(ctx, h, "repositoryUrl", `${hp}.repositoryUrl`, { required: true }),
        submittedAt: readDate(ctx, h, "submittedAt", `${hp}.submittedAt`) ?? undefined,
        reviewedAt: readDate(ctx, h, "reviewedAt", `${hp}.reviewedAt`),
        feedback: readStr(ctx, h, "feedback", `${hp}.feedback`) ?? undefined,
        status: readStr(ctx, h, "status", `${hp}.status`) ?? undefined,
        score: readNum(ctx, h, "score", `${hp}.score`),
        legacy: mergeLegacy(extraFields(h, PHIST_KNOWN)),
      };
    });

    return {
      id: taskId,
      position: tPos,
      title: readStr(ctx, t, "title", `${tp}.title`, { required: true }),
      description: readStr(ctx, t, "description", `${tp}.description`) ?? undefined,
      status: readStr(ctx, t, "status", `${tp}.status`) ?? undefined,
      repositoryUrl: readStr(ctx, t, "repositoryUrl", `${tp}.repositoryUrl`) ?? undefined,
      submittedAt: readDate(ctx, t, "submittedAt", `${tp}.submittedAt`),
      reviewedAt: readDate(ctx, t, "reviewedAt", `${tp}.reviewedAt`),
      assignedToId,
      reviewedById,
      adminFeedback: readStr(ctx, t, "adminFeedback", `${tp}.adminFeedback`) ?? undefined,
      score: readNum(ctx, t, "score", `${tp}.score`),
      ...readTimestamps(ctx, t, tp, taskId, timestamps),
      legacy: mergeLegacy(extraFields(t, PTASK_KNOWN), orphanLegacy(taskOrphans)),
      submissionHistory: history.length ? { create: history } : undefined,
    };
  });

  const data = {
    id,
    projectName: readStr(ctx, doc, "projectName", `${p}.projectName`, { required: true }),
    description: readStr(ctx, doc, "description", `${p}.description`, { required: true }),
    startDate: readDate(ctx, doc, "startDate", `${p}.startDate`, { required: true }),
    endDate: readDate(ctx, doc, "endDate", `${p}.endDate`, { required: true }),
    technologies: readStrArray(ctx, doc, "technologies", `${p}.technologies`),
    projectType: readStr(ctx, doc, "projectType", `${p}.projectType`) ?? undefined,
    status: readStr(ctx, doc, "status", `${p}.status`) ?? undefined,
    createdById,
    ...timestamps,
    legacy: mergeLegacy(
      extraFields(doc, PROJECT_KNOWN),
      orphanLegacy(orphaned),
      members.duplicates.length ? { duplicateRefs: { internIds: members.duplicates } } : undefined,
    ),
    interns: members.rows.length ? { create: members.rows } : undefined,
    tasks: tasks.length ? { create: tasks } : undefined,
  };

  return { id, ctx, data, childCounts: counts };
};

// ---------- reference sets -------------------------------------------------
// `available`: ids that exist (or will exist) in PostgreSQL.
// `source`:    every id present in the MongoDB source collection.
// A reference to an id that IS in the source but is NOT available (because
// that record failed to migrate) must not be mistaken for an orphan: the
// dependent document fails instead, so it is retried after the fix.
class RefSet {
  constructor(label, available, source) {
    this.label = label;
    this.available = available;
    this.source = source;
  }

  has(id) {
    if (this.available.has(id)) return true;
    if (this.source.has(id)) {
      throw new TransformError(
        `depends on ${this.label} ${id}, which exists in MongoDB but is not migrated (it failed) - fix that record first`,
      );
    }
    return false;
  }
}

// ---------- collection registry (migration order matters) ------------------

const COLLECTIONS = [
  { name: "users", model: "user", table: "users", transform: transformUser },
  { name: "courses", model: "course", table: "courses", transform: transformCourse },
  { name: "sprints", model: "sprint", table: "sprints", transform: transformSprint },
  { name: "lessons", model: "lesson", table: "lessons", transform: transformLesson },
  { name: "attendances", model: "attendance", table: "attendance", transform: transformAttendance },
  { name: "attendancesessions", model: "attendanceSession", table: "attendance_sessions", transform: transformAttendanceSession },
  { name: "learningassignments", model: "learningAssignment", table: "learning_assignments", transform: transformLearningAssignment },
  { name: "projects", model: "project", table: "projects", transform: transformProject },
];

module.exports = { COLLECTIONS, TransformError, RefSet };
