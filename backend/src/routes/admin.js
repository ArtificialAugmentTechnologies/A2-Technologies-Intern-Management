const express = require("express");
const path = require("path");
const fs = require("fs");

const prisma = require("../config/prisma");
const {
  userInclude,
  userToJSON,
  toUserData,
  nestedToUserData,
} = require("../models/user");
const { isValidId } = require("../utils/ids");
const { getInternCategory } = require("../utils/internCategory");
const { isValidDomain } = require("../utils/internDomain");

const userAuth = require("../middleware/auth.js");
const adminAuth = require("../middleware/adminAuth.js");

const upload = require("../middleware/upload.js");

const {
  uploadProfilePhoto,
  deleteCloudinaryImage,
} = require("../config/cloudinary.js");

const admin = express.Router();

// ==========================================
// HELPERS
// ==========================================

const parseDate = (value) => {
  if (!value) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCDate() !== day
    ) {
      return null;
    }

    return date;
  }

  if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
    const [day, month, year] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));

    if (
      date.getUTCDate() !== day ||
      date.getUTCMonth() !== month - 1 ||
      date.getUTCFullYear() !== year
    ) {
      return null;
    }

    return date;
  }

  return null;
};

const allowedStatuses = [
  "Active",
  "Pending",
  "Completed",
  "On Hold",
  "Terminated",
];

const allowedRoles = ["intern", "hr"];

const INVALID_DURATION =
  "Duration must be Full Time, 45 Days, 15 Days or 4 Days.";
const INVALID_DOMAIN = "Please select a valid domain.";
const INVALID_GRADUATION_YEAR = "Please enter a valid passed out year.";

// "2027" -> 2027, or null when it is not a sensible year.
const parseGraduationYear = (value) => {
  const year = Number(value);
  return Number.isInteger(year) && year >= 1990 && year <= 2100 ? year : null;
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateProfilePhoto = (file) => {
  if (!file) return null;

  const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedMimeTypes.includes(file.mimetype)) {
    return "Only JPG, PNG and WEBP images are allowed.";
  }

  if (file.size > 2 * 1024 * 1024) {
    return "Profile photo must be less than 2 MB.";
  }

  return null;
};

const cleanupLocalFile = (filePath) => {
  if (filePath && fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// ==========================================
// 1. ADD INTERN / HR
// ==========================================

admin.post(
  "/add-intern",
  userAuth,
  adminAuth,
  upload.single("profilePhoto"),
  async (req, res) => {
    let uploadedPublicId = null;

    try {
      const {
        fullName,
        email,
        phone,
        role,

        collegeName,
        degree,
        department,
        currentYear,
        currentSemester,
        yearSemester,
        graduationYear,

        internId,

        joiningDate,

        domain,
        internshipRole, // NEW FIELD
        duration,
        status,
        endDate,

        reportingManager,
        mentorName,
      } = req.body;

      // 1. Required fields

      const requiredFields = {
        fullName,
        email,
        phone,
        role,
        collegeName,
        degree,
        department,
        joiningDate,
        internshipRole, // NEW FIELD
        duration,
        status,
      };

      const missingFields = Object.entries(requiredFields)
        .filter(([key, value]) => !value || !String(value).trim())
        .map(([key]) => key);

      if (missingFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Please fill all required fields.",
          missingFields,
        });
      }

      // 2. Normalize

      const normalizedEmail = email.trim().toLowerCase();

      const normalizedInternId = internId ? internId.trim().toUpperCase() : "";

      // 3. Role validation

      const normalizedRole = role.trim().toLowerCase();

      if (!allowedRoles.includes(normalizedRole)) {
        return res.status(400).json({
          success: false,
          message: "Role must be intern or hr.",
        });
      }

      // Interns: one of the four internship types, a company domain and batch

      const isIntern = normalizedRole === "intern";
      const graduationYearValue = graduationYear
        ? parseGraduationYear(graduationYear)
        : null;

      if (isIntern && !getInternCategory(duration)) {
        return res.status(400).json({
          success: false,
          message: INVALID_DURATION,
        });
      }

      if ((isIntern || domain) && !isValidDomain(domain)) {
        return res.status(400).json({
          success: false,
          message: INVALID_DOMAIN,
        });
      }

      if ((isIntern || graduationYear) && !graduationYearValue) {
        return res.status(400).json({
          success: false,
          message: INVALID_GRADUATION_YEAR,
        });
      }

      // 4. Email validation

      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
          success: false,
          message: "Invalid email address.",
        });
      }

      // 5. Phone validation

      const normalizedPhone = phone.trim();

      if (!/^[0-9+\-\s()]{10,15}$/.test(normalizedPhone)) {
        return res.status(400).json({
          success: false,
          message: "Invalid phone number.",
        });
      }

      // 6. Graduation year

      let finalCurrentYear = currentYear || "";
      let finalCurrentSemester = currentSemester || "";

      if (yearSemester) {
        const academicParts = yearSemester.split("/");

        finalCurrentYear = academicParts[0] || "";
        finalCurrentSemester = academicParts[1] || "";
      }

      // 9. Status

      if (!allowedStatuses.includes(status.trim())) {
        return res.status(400).json({
          success: false,
          message: "Invalid internship status.",
        });
      }

      // 10. Date validation

      const joiningDateValue = parseDate(joiningDate);

      if (!joiningDateValue) {
        return res.status(400).json({
          success: false,
          message: "Invalid joining date.",
        });
      }

      let endDateValue = null;

      if (endDate) {
        endDateValue = parseDate(endDate);

        if (!endDateValue) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }

        if (endDateValue < joiningDateValue) {
          return res.status(400).json({
            success: false,
            message: "End date cannot be earlier than joining date.",
          });
        }
      }

      // 11. Profile photo validation

      const photoError = validateProfilePhoto(req.file);

      if (photoError) {
        return res.status(400).json({
          success: false,
          message: photoError,
        });
      }

      // 12. Duplicate email

      const existingEmail = await prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });

      if (existingEmail) {
        return res.status(409).json({
          success: false,
          message: "An account with this email already exists.",
        });
      }

      // 13. Duplicate Intern ID

      if (normalizedInternId) {
        const existingInternId = await prisma.user.findUnique({
          where: { internId: normalizedInternId },
          select: { id: true },
        });

        if (existingInternId) {
          return res.status(409).json({
            success: false,
            message: "This Intern ID is already assigned.",
          });
        }
      }

      // 14. Upload profile photo

      let profilePhoto = "";

      if (req.file) {
        const uploadResult = await uploadProfilePhoto(req.file.buffer);

        profilePhoto = uploadResult?.secure_url || uploadResult?.url || "";

        uploadedPublicId = uploadResult?.public_id || null;

        if (!profilePhoto) {
          throw new Error("Profile photo upload failed.");
        }
      }

      // 15. Create user

      const newUserInput = {
        fullName: fullName.trim(),
        email: normalizedEmail,
        role: normalizedRole,

        personalDetails: {
          profilePhoto,
          internId: normalizedInternId,
          phone: normalizedPhone,
        },

        educationDetails: {
          collegeName: collegeName.trim(),
          degree: degree.trim(),
          department: department.trim(),

          currentYear: finalCurrentYear,
          currentSemester: finalCurrentSemester,
          graduationYear: graduationYearValue,
        },

        internshipDetails: {
          // NEW FIELD
          internshipRole: internshipRole.trim(),
          domain: domain || null,

          joiningDate: joiningDateValue,
          endDate: endDateValue,

          duration: duration.trim(),
          status: status.trim(),

          reportingManager: reportingManager?.trim() || "",
          mentorName: mentorName?.trim() || "",
        },
      };

      const newUser = userToJSON(
        await prisma.user.create({
          data: nestedToUserData(newUserInput),
          include: userInclude,
        }),
      );

      return res.status(201).json({
        success: true,
        message: `${normalizedRole.toUpperCase()} added successfully.`,

        user: {
          _id: newUser._id,
          fullName: newUser.fullName,
          email: newUser.email,
          role: newUser.role,

          internId: newUser.personalDetails?.internId,
          profilePhoto: newUser.personalDetails?.profilePhoto,

          department: newUser.internshipDetails?.department,

          // NEW FIELD IN RESPONSE
          internshipRole: newUser.internshipDetails?.internshipRole,

          joiningDate: newUser.internshipDetails?.joiningDate,
          status: newUser.internshipDetails?.status,
        },
      });
    } catch (error) {
      console.error("ADD INTERN ERROR:", error);

      if (uploadedPublicId) {
        try {
          await deleteCloudinaryImage(uploadedPublicId);
        } catch (cleanupError) {
          console.error("CLOUDINARY CLEANUP ERROR:", cleanupError);
        }
      }

      return res.status(500).json({
        success: false,
        message: "Unable to add intern.",
        error: error.message,
      });
    }
  },
);

// ==========================================
// 2. GET ALL INTERNS
// ==========================================

admin.get("/getAllInterns", userAuth, adminAuth, async (req, res) => {
  try {
    const interns = (
      await prisma.user.findMany({
        where: { role: "intern" },
        orderBy: { createdAt: "desc" },
      })
    ).map(userToJSON);

    const formattedInterns = interns.map((intern) => ({
      _id: intern._id,

      fullName: intern.fullName,
      email: intern.email,

      internId: intern.personalDetails?.internId || "N/A",

      profilePhoto: intern.personalDetails?.profilePhoto || "",

      department:
        intern.internshipDetails?.department ||
        intern.educationDetails?.department ||
        "N/A",

      internshipDuration: intern.internshipDetails?.duration || "",

      domain: intern.internshipDetails?.domain || "",

      college: intern.educationDetails?.collegeName || "",

      joiningDate: intern.internshipDetails?.joiningDate || null,

      status: intern.internshipDetails?.status || "Pending",
    }));

    return res.status(200).json({
      success: true,
      totalInterns: formattedInterns.length,
      interns: formattedInterns,
    });
  } catch (error) {
    console.error("GET INTERNS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// ==========================================
// 3. GET SINGLE INTERN
// ==========================================

admin.get("/getIntern/:id", userAuth, adminAuth, async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid intern ID.",
      });
    }

    const intern = userToJSON(
      await prisma.user.findFirst({
        where: { id: req.params.id, role: "intern" },
        include: userInclude,
      }),
    );

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Intern not found.",
      });
    }

    return res.status(200).json({
      success: true,
      intern,
    });
  } catch (error) {
    console.error("GET SINGLE INTERN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// ==========================================
// 4. EDIT INTERN
// ==========================================

admin.put(
  "/editIntern/:id",
  userAuth,
  adminAuth,
  upload.single("profilePhoto"),
  async (req, res) => {
    let uploadedPublicId = null;

    try {
      if (!isValidId(req.params.id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid intern ID.",
        });
      }

      let intern = userToJSON(
        await prisma.user.findFirst({
          where: { id: req.params.id, role: "intern" },
          include: userInclude,
        }),
      );

      // Mongoose-style pending changes: setField() mirrors setField(),
      // getField() reads the pending value first (like the Mongoose document),
      // flushUpdates() mirrors intern.save().
      let pendingUpdates = {};
      const appliedUpdates = {};
      const setField = (fieldPath, value) => {
        pendingUpdates[fieldPath] = value;
        appliedUpdates[fieldPath] = value;
      };
      const getField = (fieldPath) => {
        if (fieldPath in appliedUpdates) return appliedUpdates[fieldPath];
        const [parent, child] = fieldPath.split(".");
        return child ? intern?.[parent]?.[child] : intern?.[parent];
      };
      const flushUpdates = async () => {
        const updated = await prisma.user.update({
          where: { id: intern._id },
          data: toUserData(pendingUpdates),
          include: userInclude,
        });
        pendingUpdates = {};
        intern = userToJSON(updated);
      };

      if (!intern) {
        return res.status(404).json({
          success: false,
          message: "Intern not found.",
        });
      }

      const {
        fullName,
        email,
        phone,
        collegeName,
        degree,
        department,
        currentYear,
        currentSemester,
        yearSemester,
        graduationYear,
        cgpa,
        collegeEmail,
        internId,
        joiningDate,

        domain,
        internshipRole,
        duration,
        status,
        endDate,
        reportingManager,
        mentorName,
      } = req.body;

      // Email

      if (email !== undefined) {
        const normalizedEmail = email.trim().toLowerCase();

        if (!emailRegex.test(normalizedEmail)) {
          return res.status(400).json({
            success: false,
            message: "Invalid email address.",
          });
        }

        const duplicateEmail = await prisma.user.findFirst({
          where: { email: normalizedEmail, NOT: { id: intern._id } },
          select: { id: true },
        });

        if (duplicateEmail) {
          return res.status(409).json({
            success: false,
            message: "Email already exists.",
          });
        }

        setField("email", normalizedEmail);
      }

      // Full name

      if (fullName !== undefined) {
        setField("fullName", fullName.trim());
      }

      // Phone

      if (phone !== undefined) {
        setField("personalDetails.phone", phone.trim());
      }

      // Intern ID

      if (internId !== undefined) {
        const normalizedInternId = internId.trim().toUpperCase();

        if (normalizedInternId) {
          const duplicateId = await prisma.user.findFirst({
            where: { internId: normalizedInternId, NOT: { id: intern._id } },
            select: { id: true },
          });

          if (duplicateId) {
            return res.status(409).json({
              success: false,
              message: "Intern ID already exists.",
            });
          }
        }

        setField("personalDetails.internId", normalizedInternId);
      }

      // Profile photo

      const photoError = validateProfilePhoto(req.file);

      if (photoError) {
        return res.status(400).json({
          success: false,
          message: photoError,
        });
      }

      if (req.file) {
        const uploadResult = await uploadProfilePhoto(req.file.buffer);

        const newPhoto = uploadResult?.secure_url || uploadResult?.url || "";

        uploadedPublicId = uploadResult?.public_id || null;

        if (!newPhoto) {
          throw new Error("Profile photo upload failed.");
        }

        const oldPhoto = getField("personalDetails.profilePhoto");

        setField("personalDetails.profilePhoto", newPhoto);

        // Save first, then delete old Cloudinary image if possible.
        await flushUpdates();

        if (oldPhoto && oldPhoto.includes("res.cloudinary.com")) {
          // Old photo cleanup is handled after successful save.
          // If your utility supports deletion by public ID,
          // use the stored public ID field from your schema.
        }

        uploadedPublicId = null;
      }

      // Education

      if (collegeName !== undefined) {
        setField("educationDetails.collegeName", collegeName.trim());
      }

      if (degree !== undefined) {
        setField("educationDetails.degree", degree.trim());
      }

      if (department !== undefined) {
        setField("educationDetails.department", department.trim());
      }

      if (currentYear !== undefined) {
        setField("educationDetails.currentYear", currentYear);
      }

      if (currentSemester !== undefined) {
        setField("educationDetails.currentSemester", currentSemester);
      }

      if (yearSemester !== undefined) {
        const parts = yearSemester.split("/");

        setField("educationDetails.currentYear", parts[0] || "");
        setField("educationDetails.currentSemester", parts[1] || "");
      }

      if (graduationYear !== undefined) {
        const value = parseGraduationYear(graduationYear);

        if (!value) {
          return res.status(400).json({
            success: false,
            message: INVALID_GRADUATION_YEAR,
          });
        }

        setField("educationDetails.graduationYear", value);
      }

      if (cgpa !== undefined) {
        const value = Number(cgpa);

        if (!Number.isFinite(value) || value < 0 || value > 10) {
          return res.status(400).json({
            success: false,
            message: "CGPA must be between 0 and 10.",
          });
        }

        setField("educationDetails.cgpa", value);
      }

      if (collegeEmail !== undefined) {
        const value = collegeEmail.trim().toLowerCase();

        if (value && !emailRegex.test(value)) {
          return res.status(400).json({
            success: false,
            message: "Invalid college email address.",
          });
        }

        setField("educationDetails.collegeEmail", value);
      }

      // Internship details

      if (joiningDate !== undefined) {
        const date = parseDate(joiningDate);

        if (!date) {
          return res.status(400).json({
            success: false,
            message: "Invalid joining date.",
          });
        }

        setField("internshipDetails.joiningDate", date);
      }

      if (endDate !== undefined) {
        const date = endDate ? parseDate(endDate) : null;

        if (endDate && !date) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date.",
          });
        }

        const joining = getField("internshipDetails.joiningDate");

        if (date && joining && date < joining) {
          return res.status(400).json({
            success: false,
            message: "End date cannot be earlier than joining date.",
          });
        }

        setField("internshipDetails.endDate", date);
      }

      if (domain !== undefined) {
        if (!isValidDomain(domain)) {
          return res.status(400).json({
            success: false,
            message: INVALID_DOMAIN,
          });
        }

        setField("internshipDetails.domain", domain);
      }

      if (internshipRole !== undefined) {
        setField("internshipDetails.internshipRole", internshipRole.trim());
      }

      if (duration !== undefined) {
        if (!getInternCategory(duration)) {
          return res.status(400).json({
            success: false,
            message: INVALID_DURATION,
          });
        }

        setField("internshipDetails.duration", duration.trim());
      }

      if (status !== undefined) {
        if (!allowedStatuses.includes(status)) {
          return res.status(400).json({
            success: false,
            message: "Invalid internship status.",
          });
        }

        setField("internshipDetails.status", status);
      }

      if (reportingManager !== undefined) {
        setField(
          "internshipDetails.reportingManager",
          reportingManager.trim(),
        );
      }

      if (mentorName !== undefined) {
        setField("internshipDetails.mentorName", mentorName.trim());
      }

      await flushUpdates();

      return res.status(200).json({
        success: true,
        message: "Intern updated successfully.",
        intern,
      });
    } catch (error) {
      console.error("EDIT INTERN ERROR:", error);

      if (uploadedPublicId) {
        try {
          await deleteCloudinaryImage(uploadedPublicId);
        } catch (cleanupError) {
          console.error("EDIT PHOTO CLEANUP ERROR:", cleanupError);
        }
      }

      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  },
);

// ==========================================
// 5. DELETE INTERN
// ==========================================

// The frontend (ManageInterns.tsx) calls /admin/deleteIntern/:id while the
// route was only registered as /deleteIntern/:id, so both paths are served.
admin.delete(["/deleteIntern/:id", "/admin/deleteIntern/:id"], userAuth, adminAuth, async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid intern ID.",
      });
    }

    const existingIntern = await prisma.user.findFirst({
      where: { id: req.params.id, role: "intern" },
      include: userInclude,
    });

    // Permanently removes the intern's own data in one transaction:
    // attendance and learning submissions here; the profile, documents and
    // course/project memberships go with the user row (ON DELETE CASCADE).
    // Tasks in a shared project stay with the project, but become unassigned.
    let intern = null;

    if (existingIntern) {
      const internId = existingIntern.id;

      const [, , deleted] = await prisma.$transaction([
        prisma.attendance.deleteMany({ where: { internId } }),
        prisma.learningSubmission.deleteMany({ where: { internId } }),
        prisma.user.delete({ where: { id: internId }, include: userInclude }),
      ]);

      intern = userToJSON(deleted);
    }

    if (!intern) {
      return res.status(404).json({
        success: false,
        message: "Intern not found.",
      });
    }

    const photo = intern.personalDetails?.profilePhoto;

    // Delete local uploads only.
    if (photo && photo.startsWith("/uploads/")) {
      const photoPath = path.join(__dirname, "..", photo);
      cleanupLocalFile(photoPath);
    }

    return res.status(200).json({
      success: true,
      message: "Intern deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE INTERN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = admin;
