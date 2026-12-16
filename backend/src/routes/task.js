const express = require("express");
const multer = require("multer");

const userAuth = require("../middleware/auth.js");
const adminAuth = require("../middleware/adminAuth.js");

const prisma = require("../config/prisma");
const {
  learningAssignmentInclude,
  learningAssignmentToJSON,
} = require("../models/learningAssignment.js");
const { userToJSON } = require("../models/user");
const { isValidId } = require("../utils/ids");
const cloudinary = require("../config/cloudinary.js");

const task = express.Router();

// ==========================================
// 1. MULTER CONFIGURATION
// ==========================================

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024,
    files: 30,
  },
  fileFilter: (req, file, cb) => {
    const allowedExtensions = /\.(pdf|doc|docx|zip)$/i;

    const allowedMimeTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/zip",
      "application/x-zip-compressed",
      "application/octet-stream",
    ];

    if (
      !allowedExtensions.test(file.originalname) ||
      !allowedMimeTypes.includes(file.mimetype)
    ) {
      return cb(new Error("Only PDF, DOC, DOCX and ZIP files are allowed."));
    }

    cb(null, true);
  },
});

// ==========================================
// 2. CLOUDINARY UPLOAD HELPER
// ==========================================

const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "A2-Technologies/Learning-Resources",
        resource_type: "raw",
        type: "upload",
        use_filename: true,
        unique_filename: true,
        access_mode: "public",
      },
      (error, result) => {
        if (error) return reject(error);

        resolve({
          fileName: result.public_id,
          originalName: file.originalname,
          fileUrl: result.secure_url,
          publicId: result.public_id,
          fileType: file.mimetype,
          fileSize: file.size,
        });
      },
    );

    uploadStream.end(file.buffer);
  });
};

// ==========================================
// 3. DELETE CLOUDINARY FILES
// ==========================================

const deleteCloudinaryFiles = async (publicIds) => {
  if (!publicIds || publicIds.length === 0) return;

  await Promise.allSettled(
    publicIds.map((publicId) =>
      cloudinary.uploader.destroy(publicId, {
        resource_type: "raw",
        type: "upload",
      }),
    ),
  );
};

// ==========================================
// 4. ERROR HANDLER
// ==========================================

const handleUploadError = (error, res) => {
  if (error instanceof multer.MulterError) {
    return res.status(400).json({
      success: false,
      message:
        error.code === "LIMIT_FILE_SIZE"
          ? "File size must be below 10 MB."
          : error.code === "LIMIT_FILE_COUNT"
            ? "Maximum 30 files allowed."
            : error.message,
    });
  }

  if (error.message?.startsWith("Only PDF")) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return res.status(500).json({
    success: false,
    message: error.message || "Something went wrong.",
  });
};

// ==========================================
// 5. UPLOAD LEARNING RESOURCE
// ==========================================

task.post(
  "/uploadLearningResource",
  userAuth,
  adminAuth,
  upload.single("file"),
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a file.",
        });
      }

      const title =
        typeof req.body.title === "string" ? req.body.title.trim() : "";

      const uploadedResource = await uploadToCloudinary(req.file);

      return res.status(201).json({
        success: true,
        message: "Learning resource uploaded successfully.",
        resource: {
          title: title || uploadedResource.originalName,
          ...uploadedResource,
        },
      });
    } catch (error) {
      console.error("Learning Resource Upload Error:", error);
      return handleUploadError(error, res);
    }
  },
);

// ==========================================
// DIRECT UPLOADS (browser -> Cloudinary)
// ==========================================

const RESOURCE_FOLDER = "A2-Technologies/Learning-Resources";

// Gives the admin's browser permission for one upload. The API secret stays here.
task.post("/learningResourceSignature", userAuth, adminAuth, (req, res) => {
  const { cloud_name, api_key, api_secret } = cloudinary.config();

  const params = {
    access_mode: "public",
    folder: RESOURCE_FOLDER,
    timestamp: Math.round(Date.now() / 1000),
    unique_filename: true,
    use_filename: true,
  };

  return res.status(200).json({
    success: true,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloud_name}/raw/upload`,
    fields: {
      ...params,
      api_key,
      signature: cloudinary.utils.api_sign_request(params, api_secret),
    },
  });
});

// Cloudinary signs its answer, so a file that was not uploaded with our
// permission is refused.
const isOurUpload = (upload) =>
  typeof upload?.publicId === "string" &&
  upload.publicId.startsWith(`${RESOURCE_FOLDER}/`) &&
  typeof upload.originalName === "string" &&
  /\.(pdf|doc|docx|zip)$/i.test(upload.originalName) &&
  Number.isInteger(upload.version) &&
  typeof upload.signature === "string" &&
  cloudinary.utils.verify_api_response_signature(
    upload.publicId,
    upload.version,
    upload.signature,
  );

// ==========================================
// 6. ASSIGN LEARNING TASK
// ==========================================

task.post(
  "/assignLearningTask",
  userAuth,
  adminAuth,
  upload.none(),
  async (req, res) => {
    const uploadedPublicIds = [];

    try {
      // --------------------------------------
      // 1. READ FORM DATA
      // --------------------------------------

      const {
        courseName,
        description,
        startDate,
        endDate,
        totalDays,
        assignmentType,
      } = req.body;

      let internIds;
      let tasks;

      try {
        internIds = JSON.parse(req.body.internIds || "[]");
        tasks = JSON.parse(req.body.tasks || "[]");
      } catch (error) {
        return res.status(400).json({
          success: false,
          message: "Invalid internIds or tasks JSON format.",
        });
      }

      // --------------------------------------
      // 2. BASIC VALIDATION
      // --------------------------------------

      if (
        !courseName?.trim() ||
        !startDate ||
        !endDate ||
        totalDays === undefined ||
        !Array.isArray(internIds) ||
        !Array.isArray(tasks) ||
        !assignmentType
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide all required assignment details.",
        });
      }

      if (!["Daily", "Module"].includes(assignmentType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assignment type.",
        });
      }

      if (!internIds.length) {
        return res.status(400).json({
          success: false,
          message: "Please select at least one intern.",
        });
      }

      if (!tasks.length) {
        return res.status(400).json({
          success: false,
          message: "At least one task is required.",
        });
      }

      if (
        !Number.isInteger(Number(totalDays)) ||
        Number(totalDays) !== tasks.length ||
        Number(totalDays) < 1
      ) {
        return res.status(400).json({
          success: false,
          message: "Total tasks must match the number of days/modules.",
        });
      }

      // --------------------------------------
      // 3. VALIDATE INTERN IDS
      // --------------------------------------

      const invalidIds = internIds.filter((id) => !isValidId(id));

      if (invalidIds.length) {
        return res.status(400).json({
          success: false,
          message: "Invalid intern ID found.",
        });
      }

      const uniqueInternIds = [
        ...new Set(internIds.map((id) => id.toString())),
      ];

      const validInterns = await prisma.user.findMany({
        where: { id: { in: uniqueInternIds }, role: "intern" },
        select: { id: true },
      });

      if (validInterns.length !== uniqueInternIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more selected users are invalid.",
        });
      }

      // --------------------------------------
      // 4. VALIDATE DATES
      // --------------------------------------

      const assignmentStartDate = new Date(startDate);
      const assignmentEndDate = new Date(endDate);

      if (
        Number.isNaN(assignmentStartDate.getTime()) ||
        Number.isNaN(assignmentEndDate.getTime()) ||
        assignmentEndDate < assignmentStartDate
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid assignment dates.",
        });
      }

      // --------------------------------------
      // 5. VALIDATE ADMIN
      // --------------------------------------

      const adminId = req.user?._id;

      if (!adminId) {
        return res.status(401).json({
          success: false,
          message: "Admin authentication required.",
        });
      }

      // --------------------------------------
      // 6. PREPARE TASKS AND CHECK UPLOADED RESOURCES
      // --------------------------------------

      const preparedTasks = [];

      for (let index = 0; index < tasks.length; index++) {
        const currentTask = tasks[index];

        if (
          !currentTask ||
          typeof currentTask.title !== "string" ||
          !currentTask.title.trim()
        ) {
          throw new Error(`Task ${index + 1} title is required.`);
        }

        if (
          currentTask.resources !== undefined &&
          !Array.isArray(currentTask.resources)
        ) {
          throw new Error(`Invalid resources in task ${index + 1}.`);
        }

        const resources = [];

        for (const resource of currentTask.resources || []) {
          if (
            !resource ||
            typeof resource.title !== "string" ||
            !resource.title.trim() ||
            !isOurUpload(resource.upload)
          ) {
            throw new Error(`Invalid resource details in task ${index + 1}.`);
          }

          const { publicId, version, originalName, fileType, fileSize } =
            resource.upload;

          uploadedPublicIds.push(publicId);

          resources.push({
            position: resources.length,
            title: resource.title.trim(),
            fileName: publicId,
            originalName,
            fileUrl: cloudinary.url(publicId, {
              resource_type: "raw",
              secure: true,
              version,
              urlAnalytics: false,
            }),
            publicId,
            fileType: String(fileType || ""),
            fileSize: Number(fileSize) || 0,
          });
        }

        // --------------------------------------
        // CREATE INDIVIDUAL INTERN SUBMISSIONS
        // --------------------------------------

        const submissions = uniqueInternIds.map((internId, position) => ({
          position,

          internId,

          repositoryUrl: "",

          status: "Not Submitted",

          adminFeedback: "",

          score: null,

          submittedAt: null,

          reviewedAt: null,

          reviewedById: null,
        }));

        preparedTasks.push({
          position: index,

          dayNumber: index + 1,

          title: currentTask.title.trim(),

          description:
            typeof currentTask.description === "string"
              ? currentTask.description.trim()
              : "",

          learningObjectives: Array.isArray(currentTask.learningObjectives)
            ? currentTask.learningObjectives
                .filter((item) => typeof item === "string")
                .map((item) => item.trim())
                .filter(Boolean)
            : [],

          topics: Array.isArray(currentTask.topics)
            ? currentTask.topics
                .filter((item) => typeof item === "string")
                .map((item) => item.trim())
                .filter(Boolean)
            : [],

          duration:
            typeof currentTask.duration === "string"
              ? currentTask.duration
              : "",

          resources: { create: resources },

          // Every intern gets an individual submission entry
          submissions: { create: submissions },
        });
      }

      // --------------------------------------
      // 7. CREATE ONE ASSIGNMENT
      // --------------------------------------

      const createdAssignment = learningAssignmentToJSON(
        await prisma.learningAssignment.create({
          data: {
            courseName: courseName.trim(),

            description:
              typeof description === "string" ? description.trim() : "",

            assignmentType,

            startDate: assignmentStartDate,

            endDate: assignmentEndDate,

            totalDays: Number(totalDays),

            interns: {
              create: uniqueInternIds.map((internId, position) => ({
                internId,
                position,
              })),
            },

            assignedById: adminId,

            tasks: { create: preparedTasks },
          },
          include: learningAssignmentInclude,
        }),
      );

      // --------------------------------------
      // 8. SUCCESS RESPONSE
      // --------------------------------------

      return res.status(201).json({
        success: true,

        message: `Learning plan assigned successfully to ${uniqueInternIds.length} intern(s).`,

        totalAssigned: uniqueInternIds.length,

        assignmentType,

        assignment: createdAssignment,
      });
    } catch (error) {
      console.error("Assign Learning Task Error:", error);

      // --------------------------------------
      // 9. CLOUDINARY CLEANUP
      // --------------------------------------

      if (uploadedPublicIds.length) {
        try {
          await deleteCloudinaryFiles(uploadedPublicIds);
        } catch (cleanupError) {
          console.error("Cloudinary cleanup error:", cleanupError);
        }
      }

      const clientErrors = [
        "title is required",
        "Invalid",
      ];

      const isClientError = clientErrors.some((message) =>
        error.message?.includes(message),
      );

      return res.status(isClientError ? 400 : 500).json({
        success: false,

        message: isClientError
          ? error.message
          : "Failed to assign learning plan.",

        error: error.message,
      });
    }
  },
);

// ==========================================
// INTERN - SUBMIT DAILY LEARNING TASK
// ==========================================

task.post("/submitLearningAssignment", userAuth, async (req, res) => {
  try {
    const internId = req.user?._id;

    const { assignmentId, taskNumber, repositoryUrl } = req.body;

    // --------------------------------------
    // 1. VALIDATION
    // --------------------------------------

    if (!internId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    if (!assignmentId || taskNumber === undefined || !repositoryUrl?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Assignment ID, task number and repository URL are required.",
      });
    }

    if (!isValidId(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID.",
      });
    }

    const parsedTaskNumber = Number(taskNumber);

    if (!Number.isInteger(parsedTaskNumber) || parsedTaskNumber < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid task number.",
      });
    }

    // --------------------------------------
    // 2. GITHUB URL VALIDATION
    // --------------------------------------

    const githubRegex = /^https:\/\/(www\.)?github\.com\/[\w.-]+\/[\w.-]+\/?$/i;

    const cleanedRepositoryUrl = repositoryUrl.trim();

    if (!githubRegex.test(cleanedRepositoryUrl)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid GitHub repository URL.",
      });
    }

    // --------------------------------------
    // 3. FIND ASSIGNMENT
    // --------------------------------------

    const assignmentRow = await prisma.learningAssignment.findFirst({
      where: { id: assignmentId, interns: { some: { internId } } },
      include: learningAssignmentInclude,
    });

    const assignment = assignmentRow
      ? learningAssignmentToJSON(assignmentRow)
      : null;

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Learning assignment not found.",
      });
    }

    // --------------------------------------
    // 4. FIND TASK
    // --------------------------------------

    const learningTask = assignment.tasks.find(
      (item) => Number(item.dayNumber) === parsedTaskNumber,
    );

    if (!learningTask) {
      return res.status(404).json({
        success: false,
        message: "Learning task not found.",
      });
    }

    // --------------------------------------
    // 5. FIND INTERN SUBMISSION
    // --------------------------------------

    const submission = learningTask.submissions.find(
      (item) => String(item.internId) === String(internId),
    );

    if (!submission) {
      return res.status(404).json({
        success: false,
        message: "Your submission record was not found.",
      });
    }

    // --------------------------------------
    // 6. CHECK SUBMISSION STATUS
    // --------------------------------------

    if (submission.status === "Verified") {
      return res.status(400).json({
        success: false,
        message: "This task has already been verified.",
      });
    }

    if (
      !["Not Submitted", "Submitted", "Changes Requested"].includes(
        submission.status,
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid submission status.",
      });
    }

    // --------------------------------------
    // 7. UPDATE ATTEMPT HISTORY
    // --------------------------------------

    const previousAttempt = {
      repositoryUrl: submission.repositoryUrl || "",
      status: submission.status,
      adminFeedback: submission.adminFeedback || "",
      submittedAt: submission.submittedAt || null,
      reviewedAt: submission.reviewedAt || null,
    };

    // The attempt sub-schema only stores repositoryUrl and submittedAt;
    // Mongoose strict mode dropped the other previousAttempt keys.
    const shouldRecordAttempt =
      submission.repositoryUrl &&
      ["Submitted", "Changes Requested"].includes(submission.status);

    // --------------------------------------
    // 8. UPDATE SUBMISSION + 9. SAVE ASSIGNMENT
    // --------------------------------------

    const submittedAt = new Date();

    const updatedSubmission = await prisma.$transaction(async (tx) => {
      if (shouldRecordAttempt) {
        await tx.learningSubmissionAttempt.create({
          data: {
            submissionId: submission._id,
            position: submission.attempts.length,
            repositoryUrl: previousAttempt.repositoryUrl,
            submittedAt: previousAttempt.submittedAt,
          },
        });
      }

      const updated = await tx.learningSubmission.update({
        where: { id: submission._id },
        data: {
          repositoryUrl: cleanedRepositoryUrl,
          status: "Submitted",
          adminFeedback: "",
          score: null,
          submittedAt,
          reviewedAt: null,
          reviewedById: null,
        },
        include: { attempts: { orderBy: { position: "asc" } } },
      });

      // Saving the assignment bumped its updatedAt in Mongoose.
      await tx.learningAssignment.update({
        where: { id: assignment._id },
        data: { updatedAt: new Date() },
      });

      return updated;
    });

    submission.repositoryUrl = updatedSubmission.repositoryUrl;
    submission.status = updatedSubmission.status;
    submission.adminFeedback = updatedSubmission.adminFeedback;
    submission.score = updatedSubmission.score;
    submission.submittedAt = updatedSubmission.submittedAt;
    submission.reviewedAt = updatedSubmission.reviewedAt;
    submission.attempts = updatedSubmission.attempts.map((attempt) => ({
      repositoryUrl: attempt.repositoryUrl,
      submittedAt: attempt.submittedAt,
      _id: attempt.id,
    }));

    // --------------------------------------
    // 10. SUCCESS RESPONSE
    // --------------------------------------

    return res.status(200).json({
      success: true,
      message: "Learning task submitted successfully.",
      submission: {
        assignmentId: assignment._id,
        taskNumber: learningTask.dayNumber,
        taskTitle: learningTask.title,
        repositoryUrl: submission.repositoryUrl,
        status: submission.status,
        adminFeedback: submission.adminFeedback,
        score: submission.score,
        submittedAt: submission.submittedAt,
        reviewedAt: submission.reviewedAt,
        attempts: submission.attempts,
      },
    });
  } catch (error) {
    console.error("Submit Learning Assignment Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to submit learning task.",
      error: error.message,
    });
  }
});

// ==========================================
// INTERN - HOW FAR I AM WITH A LEARNING TASK
// ==========================================

task.put("/updateLearningProgress", userAuth, async (req, res) => {
  try {
    const { taskId, progress } = req.body ?? {};

    if (
      !isValidId(taskId) ||
      !Number.isInteger(progress) ||
      progress < 0 ||
      progress > 95
    ) {
      return res.status(400).json({
        success: false,
        message: "Progress must be between 0 and 95.",
      });
    }

    // Only my own task, and only while it is not waiting for or past review.
    const { count } = await prisma.learningSubmission.updateMany({
      where: {
        taskId,
        internId: req.user._id,
        status: { in: ["Not Submitted", "Changes Requested"] },
      },
      data: { progress },
    });

    if (count === 0) {
      return res.status(404).json({
        success: false,
        message: "This task cannot be updated.",
      });
    }

    return res.status(200).json({ success: true, message: "Progress saved." });
  } catch (error) {
    console.error("Update Learning Progress Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save progress.",
    });
  }
});

// ==========================================
// GET INTERN LEARNING ASSIGNMENTS
// ==========================================

task.get("/getMyLearningAssignments", userAuth, async (req, res) => {
  try {
    const internId = req.user?._id || req.user?.id;

    if (!internId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const assignments = (
      await prisma.learningAssignment.findMany({
        where: { interns: { some: { internId } } },
        include: learningAssignmentInclude,
        orderBy: { createdAt: "desc" },
      })
    ).map(learningAssignmentToJSON);

    const myAssignments = assignments.map((assignment) => ({
      ...assignment,

      tasks: assignment.tasks.map((task) => {
        const mySubmission = (task.submissions || []).find(
          (submission) => String(submission.internId) === String(internId),
        );

        return {
          ...task,

          // Return only logged-in intern's submission
          mySubmission: mySubmission
            ? {
                repositoryUrl: mySubmission.repositoryUrl,
                status: mySubmission.status,
                progress: mySubmission.progress,
                adminFeedback: mySubmission.adminFeedback,
                score: mySubmission.score,
                submittedAt: mySubmission.submittedAt,
                reviewedAt: mySubmission.reviewedAt,
                attempts: mySubmission.attempts,
              }
            : {
                repositoryUrl: "",
                status: "Not Submitted",
                progress: 0,
                adminFeedback: "",
                score: null,
                submittedAt: null,
                reviewedAt: null,
                attempts: [],
              },

          // Hide other interns' submissions
          submissions: undefined,
        };
      }),
    }));

    return res.status(200).json({
      success: true,
      count: myAssignments.length,
      assignments: myAssignments,
    });
  } catch (error) {
    console.error("Get My Learning Assignments Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch learning assignments.",
    });
  }
});

// ==========================================
// INTERN - SUBMIT LEARNING ASSIGNMENT
// ==========================================

// ==========================================
// ADMIN: GET ALL INTERN LEARNING SUBMISSIONS
// ==========================================

task.get(
  "/getLearningSubmissionsForAdmin",
  userAuth,
  adminAuth,
  async (req, res) => {
    try {
      // ==========================================
      // 1. FETCH ALL LEARNING ASSIGNMENTS
      // ==========================================

      const assignments = (
        await prisma.learningAssignment.findMany({
          include: learningAssignmentInclude,
          orderBy: { createdAt: "desc" },
        })
      ).map(learningAssignmentToJSON);

      // ==========================================
      // 2. COLLECT INTERN IDS
      // ==========================================

      const internIds = new Set();

      assignments.forEach((assignment) => {
        assignment.tasks?.forEach((task) => {
          task.submissions?.forEach((submission) => {
            if (submission.internId) {
              internIds.add(submission.internId.toString());
            }
          });
        });
      });

      // ==========================================
      // 3. FETCH INTERN DETAILS
      // ==========================================

      const interns = (
        await prisma.user.findMany({
          where: { id: { in: Array.from(internIds) } },
        })
      ).map(userToJSON);

      const internMap = new Map();

      interns.forEach((intern) => {
        internMap.set(intern._id.toString(), intern);
      });

      // ==========================================
      // 4. BUILD SUBMISSION RESPONSE
      // ==========================================

      const submissions = [];

      assignments.forEach((assignment) => {
        assignment.tasks?.forEach((task) => {
          task.submissions?.forEach((submission) => {
            const repositoryUrl = submission.repositoryUrl?.trim();

            // Ignore submissions without repository URL
            if (!repositoryUrl) return;

            const internId = submission.internId?.toString();

            const intern = internMap.get(internId);

            if (!intern) {
              console.log("Intern not found for submission:", internId);
              return;
            }

            const internName =
              intern.name ||
              intern.fullName ||
              `${intern.firstName || ""} ${intern.lastName || ""}`.trim() ||
              "Unknown Intern";

            submissions.push({
              submissionId: submission._id?.toString() || "",

              assignmentId: assignment._id.toString(),

              assignmentName: assignment.courseName,

              assignmentType: assignment.assignmentType,

              assignmentStartDate: assignment.startDate,

              assignmentEndDate: assignment.endDate,

              totalDays: assignment.totalDays,

              taskId: task._id?.toString() || "",

              taskNumber: task.dayNumber,

              taskTitle: task.title,

              taskDescription: task.description,

              duration: task.duration,

              intern: {
                _id: intern._id.toString(),
                name: internName,
                firstName: intern.firstName,
                lastName: intern.lastName,
                email: intern.email,
                role: intern.role,

                internId: intern.personalDetails?.internId || "",

                profilePhoto: intern.personalDetails?.profilePhoto || "",
              },

              repositoryUrl,

              status: submission.status,

              adminFeedback: submission.adminFeedback || "",

              score: submission.score ?? null,

              submittedAt: submission.submittedAt || null,

              reviewedAt: submission.reviewedAt || null,

              reviewedBy: submission.reviewedBy?.toString() || null,

              attempts: submission.attempts || [],
            });
          });
        });
      });

      // ==========================================
      // 5. SORT LATEST SUBMISSIONS FIRST
      // ==========================================

      submissions.sort((a, b) => {
        return (
          new Date(b.submittedAt || 0).getTime() -
          new Date(a.submittedAt || 0).getTime()
        );
      });

      // ==========================================
      // 6. SUMMARY
      // ==========================================

      const summary = {
        totalSubmissions: submissions.length,

        pending: submissions.filter((item) => item.status === "Submitted")
          .length,

        changesRequested: submissions.filter(
          (item) => item.status === "Changes Requested",
        ).length,

        verified: submissions.filter((item) => item.status === "Verified")
          .length,

        notSubmitted: 0,
      };

      // ==========================================
      // 7. DEBUG LOGS
      // ==========================================

      console.log("--------------------------------");

      console.log("Total Assignments:", assignments.length);

      console.log("Total Interns Found:", interns.length);

      console.log("Total Admin Submissions:", submissions.length);

      console.log("Summary:", summary);

      console.log("--------------------------------");

      // ==========================================
      // 8. RESPONSE
      // ==========================================

      return res.status(200).json({
        success: true,
        message: "Learning submissions fetched successfully.",
        summary,
        totalSubmissions: submissions.length,
        submissions,
      });
    } catch (error) {
      console.error("Get Admin Learning Submissions Error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to fetch learning submissions.",
        error: error.message,
      });
    }
  },
);

task.post(
  "/reviewLearningSubmission",
  userAuth,
  adminAuth,
  async (req, res) => {
    try {
      const { assignmentId, taskNumber, internId, action, adminFeedback } =
        req.body;

      // 1. Validate required fields
      if (!assignmentId || !taskNumber || !internId || !action) {
        return res.status(400).json({
          success: false,
          message: "Required fields are missing.",
        });
      }

      // 2. Validate action
      if (!["Verified", "Changes Requested"].includes(action)) {
        return res.status(400).json({
          success: false,
          message: "Invalid action. Use Verified or Changes Requested.",
        });
      }

      // 3. Feedback required for Request Changes
      if (action === "Changes Requested" && !adminFeedback?.trim()) {
        return res.status(400).json({
          success: false,
          message: "Please provide feedback before requesting changes.",
        });
      }

      // 4. Validate ObjectIds
      if (!isValidId(assignmentId) || !isValidId(internId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assignment or intern ID.",
        });
      }

      // 5. Find assignment
      const assignmentRow = await prisma.learningAssignment.findUnique({
        where: { id: assignmentId },
        include: learningAssignmentInclude,
      });

      const assignment = assignmentRow
        ? learningAssignmentToJSON(assignmentRow)
        : null;

      if (!assignment) {
        return res.status(404).json({
          success: false,
          message: "Learning assignment not found.",
        });
      }

      // 6. Find task using dayNumber
      const selectedTask = assignment.tasks.find(
        (task) => task.dayNumber === Number(taskNumber),
      );

      if (!selectedTask) {
        return res.status(404).json({
          success: false,
          message: "Learning task not found.",
        });
      }

      // 7. Find intern submission
      const submission = selectedTask.submissions.find(
        (item) => item.internId?.toString() === internId,
      );

      if (!submission) {
        return res.status(404).json({
          success: false,
          message: "Intern submission not found.",
        });
      }

      // 8. Check submission status
      if (!submission.repositoryUrl) {
        return res.status(400).json({
          success: false,
          message: "Intern has not submitted the repository URL.",
        });
      }

      if (submission.status !== "Submitted") {
        return res.status(400).json({
          success: false,
          message: `Cannot review submission with status: ${submission.status}`,
        });
      }

      // 9. Update review
      const reviewed = await prisma.$transaction(async (tx) => {
        const updated = await tx.learningSubmission.update({
          where: { id: submission._id },
          data: {
            status: action,
            adminFeedback:
              action === "Changes Requested" ? adminFeedback.trim() : "",
            reviewedAt: new Date(),
            reviewedById: req.user._id,
          },
        });

        // 10. Save assignment (bumps updatedAt like Mongoose save)
        await tx.learningAssignment.update({
          where: { id: assignment._id },
          data: { updatedAt: new Date() },
        });

        return updated;
      });

      submission.status = reviewed.status;
      submission.adminFeedback = reviewed.adminFeedback;
      submission.reviewedAt = reviewed.reviewedAt;
      submission.reviewedBy = reviewed.reviewedById;

      return res.status(200).json({
        success: true,
        message:
          action === "Verified"
            ? "Submission verified successfully."
            : "Changes requested successfully.",
        submission: {
          assignmentId: assignment._id,
          taskNumber: selectedTask.dayNumber,
          taskTitle: selectedTask.title,
          internId: submission.internId,
          repositoryUrl: submission.repositoryUrl,
          status: submission.status,
          adminFeedback: submission.adminFeedback,
          score: submission.score,
          submittedAt: submission.submittedAt,
          reviewedAt: submission.reviewedAt,
          reviewedBy: submission.reviewedBy,
        },
      });
    } catch (error) {
      console.error("Review Learning Submission Error:", error);

      return res.status(500).json({
        success: false,
        message: "Failed to review learning submission.",
        error: error.message,
      });
    }
  },
);

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = task;
