const { compact, legacyFields, byPosition } = require("./serialize");

// Include used whenever a full user document (with documents[]) is returned.
const userInclude = {
  documents: { orderBy: { position: "asc" } },
};

const documentToJSON = (doc) => ({
  ...legacyFields(doc.legacy),
  ...compact({
    _id: doc.id,
    documentName: doc.documentName,
    category: doc.category,
    fileName: doc.fileName,
    fileUrl: doc.fileUrl,
    publicId: doc.publicId,
    fileType: doc.fileType,
    fileSize: doc.fileSize,
    uploadedAt: doc.uploadedAt,
    verificationStatus: doc.verificationStatus,
    verifiedBy: doc.verifiedById,
    remarks: doc.remarks,
  }),
});

// Rebuilds the nested Mongoose user shape:
// { _id, fullName, email, role, personalDetails, internshipDetails,
//   educationDetails, skills, documents, isActive, createdAt, updatedAt }
// Defaults that Mongoose applied on read are applied here too.
// The password hash is never included.
const userToJSON = (user) => {
  if (!user) return null;

  return {
    ...legacyFields(user.legacy),
    _id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,

    personalDetails: compact({
      profilePhoto: user.profilePhoto ?? "",
      internId: user.internId,
      dateOfBirth: user.dateOfBirth,
      gender: user.gender,
      phone: user.phone,
      personalEmail: user.personalEmail,
      address: user.address,
    }),

    internshipDetails: compact({
      internshipId: user.internshipId,
      department: user.internshipDepartment,
      internshipRole: user.internshipRole,
      domain: user.internshipDomain,
      internshipType: user.internshipType,
      joiningDate: user.joiningDate,
      endDate: user.internshipEndDate,
      duration: user.internshipDuration,
      reportingManager: user.reportingManager,
      mentorName: user.mentorName,
      status: user.internshipStatus ?? "Active",
    }),

    educationDetails: compact({
      collegeName: user.collegeName,
      degree: user.degree ?? "",
      department: user.educationDepartment,
      currentYear: user.currentYear,
      currentSemester: user.currentSemester,
      graduationYear: user.graduationYear,
      cgpa: user.cgpa,
      collegeEmail: user.collegeEmail,
    }),

    skills: {
      programmingLanguages: user.programmingLanguages ?? [],
      frameworks: user.frameworks ?? [],
      databases: user.databases ?? [],
      toolsAndTechnologies: user.toolsAndTechnologies ?? [],
      softSkills: user.softSkills ?? [],
    },

    documents: (user.documents ?? []).slice().sort(byPosition).map(documentToJSON),

    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

// Minimal populated-user shapes (Mongoose .populate(path, "fields")).
const pickUser = (user, fields) => {
  if (!user) return null;
  const full = userToJSON(user);
  const result = { _id: full._id };

  for (const field of fields) {
    if (field.includes(".")) {
      const [parent, child] = field.split(".");
      if (full[parent]?.[child] !== undefined) {
        result[parent] = { ...(result[parent] || {}), [child]: full[parent][child] };
      }
    } else if (full[field] !== undefined) {
      result[field] = full[field];
    }
  }

  return result;
};

// Mongoose path -> Prisma column, for nested $set-style updates.
const USER_FIELD_MAP = {
  fullName: "fullName",
  email: "email",
  role: "role",
  isActive: "isActive",

  "personalDetails.profilePhoto": "profilePhoto",
  "personalDetails.internId": "internId",
  "personalDetails.dateOfBirth": "dateOfBirth",
  "personalDetails.gender": "gender",
  "personalDetails.phone": "phone",
  "personalDetails.personalEmail": "personalEmail",
  "personalDetails.address": "address",

  "internshipDetails.internshipId": "internshipId",
  "internshipDetails.department": "internshipDepartment",
  "internshipDetails.internshipRole": "internshipRole",
  "internshipDetails.domain": "internshipDomain",
  "internshipDetails.internshipType": "internshipType",
  "internshipDetails.joiningDate": "joiningDate",
  "internshipDetails.endDate": "internshipEndDate",
  "internshipDetails.duration": "internshipDuration",
  "internshipDetails.reportingManager": "reportingManager",
  "internshipDetails.mentorName": "mentorName",
  "internshipDetails.status": "internshipStatus",

  "educationDetails.collegeName": "collegeName",
  "educationDetails.degree": "degree",
  "educationDetails.department": "educationDepartment",
  "educationDetails.currentYear": "currentYear",
  "educationDetails.currentSemester": "currentSemester",
  "educationDetails.graduationYear": "graduationYear",
  "educationDetails.cgpa": "cgpa",
  "educationDetails.collegeEmail": "collegeEmail",

  "skills.programmingLanguages": "programmingLanguages",
  "skills.frameworks": "frameworks",
  "skills.databases": "databases",
  "skills.toolsAndTechnologies": "toolsAndTechnologies",
  "skills.softSkills": "softSkills",
};

// Mongoose schema setters (lowercase/trim) applied on write.
const LOWERCASE_TRIM = new Set(["email", "personalEmail", "collegeEmail"]);
const TRIM = new Set(["fullName", "phone", "address"]);

// Convert a Mongoose-style { "personalDetails.phone": "..." } update into
// Prisma column data. Unknown paths are dropped, exactly as Mongoose's strict
// mode silently ignored paths that were not in the schema.
const toUserData = (mongoStyleUpdate) => {
  const data = {};
  for (const [path, value] of Object.entries(mongoStyleUpdate)) {
    const column = USER_FIELD_MAP[path];
    if (!column) continue;
    let finalValue = value;
    if (typeof finalValue === "string" && LOWERCASE_TRIM.has(column)) {
      finalValue = finalValue.trim().toLowerCase();
    } else if (typeof finalValue === "string" && TRIM.has(column)) {
      finalValue = finalValue.trim();
    }
    data[column] = finalValue;
  }
  return data;
};

// Convert a nested Mongoose-style user object
// ({ fullName, personalDetails: { phone }, ... }) into Prisma column data.
const nestedToUserData = (nested) => {
  const flat = {};
  for (const [key, value] of Object.entries(nested)) {
    if (
      value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      !(value instanceof Date)
    ) {
      for (const [childKey, childValue] of Object.entries(value)) {
        flat[`${key}.${childKey}`] = childValue;
      }
    } else {
      flat[key] = value;
    }
  }
  return toUserData(flat);
};

module.exports = {
  nestedToUserData,
  userInclude,
  userToJSON,
  pickUser,
  toUserData,
  USER_FIELD_MAP,
};
