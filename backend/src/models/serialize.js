// Shared helpers that turn Prisma rows back into the JSON shapes the
// Mongoose models used to produce, so API responses stay compatible.

// Remove null/undefined keys (Mongoose omits paths that were never set).
const compact = (object) => {
  const result = {};
  for (const [key, value] of Object.entries(object)) {
    if (value !== null && value !== undefined) result[key] = value;
  }
  return result;
};

// Fields from the original MongoDB document that the Mongoose schema did not
// define (e.g. `firstName`, `authProvider`). Mongoose returned them as part of
// the document, so we keep returning them. Internal keys are not exposed.
const legacyFields = (legacy) => {
  if (!legacy || typeof legacy !== "object" || Array.isArray(legacy)) return {};
  // Migration bookkeeping keys are stored for auditing but not returned.
  const { __v, orphanedRefs, duplicateRefs, unmappedNested, migrationNotes, ...rest } = legacy;
  return rest;
};

// For a reference that was orphaned in MongoDB (pointed to a deleted user),
// the original ObjectId is preserved in legacy.orphanedRefs.
const refId = (value, legacy, key) => {
  if (value) return value;
  return legacy?.orphanedRefs?.[key] ?? null;
};

const byPosition = (a, b) => a.position - b.position;

module.exports = { compact, legacyFields, refId, byPosition };
