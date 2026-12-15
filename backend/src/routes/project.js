const express = require("express");

const project = express.Router();

const prisma = require("../config/prisma");
const { projectInclude, projectToJSON } = require("../models/project");
const { isValidId } = require("../utils/ids");

const userAuth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");

// Loads one project in the Mongoose document shape
// (internIds as id strings, tasks[] with _id and submissionHistory[]).
const loadProject = async (projectId) => {
  const row = await prisma.project.findUnique({
    where: { id: projectId },
    include: projectInclude(),
  });
  return row ? { row, data: projectToJSON(row) } : null;
};

// ==========================================
// 1. ASSIGN PROJECT TO INTERNS
// ==========================================

project.post("/assignProject", userAuth, adminAuth, async (req, res) => {
  try {
    const {
      projectName,
      description,
      internIds,
      startDate,
      endDate,
      technologies,
      tasks,
    } = req.body;

    // --------------------------------------
    // VALIDATION
    // --------------------------------------

    if (
      !projectName?.trim() ||
      !description?.trim() ||
      !startDate ||
      !endDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required project details.",
      });
    }

    if (!Array.isArray(internIds) || internIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one intern.",
      });
    }

    if (!Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add at least one project task.",
      });
    }

    if (!Array.isArray(technologies) || technologies.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please add project technologies.",
      });
    }

    // --------------------------------------
    // VALIDATE INTERN IDS
    // --------------------------------------

    const invalidIds = internIds.some((id) => !isValidId(id));

    if (invalidIds) {
      return res.status(400).json({
        success: false,
        message: "Invalid intern ID found.",
      });
    }

    const uniqueInternIds = [...new Set(internIds.map((id) => id.toString()))];

    const interns = await prisma.user.findMany({
      where: { id: { in: uniqueInternIds }, role: "intern" },
      select: { id: true },
    });

    if (interns.length !== uniqueInternIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more selected users are not valid interns.",
      });
    }

    // --------------------------------------
    // VALIDATE DATES
    // --------------------------------------

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid project dates.",
      });
    }

    if (end < start) {
      return res.status(400).json({
        success: false,
        message: "End date cannot be before start date.",
      });
    }

    // --------------------------------------
    // VALIDATE TASKS
    // --------------------------------------

    const formattedTasks = tasks.map((task, index) => ({
      position: index,
      title: task.title?.trim(),
      description: task.description?.trim() || "",
      assignedToId: task.assignedTo ? String(task.assignedTo) : null,
      status: "Pending",
      repositoryUrl: "",
      submittedAt: null,
      reviewedAt: null,
      reviewedById: null,
      adminFeedback: "",
      score: null,
    }));
    const invalidTask = formattedTasks.some((task) => !task.title);

    if (invalidTask) {
      return res.status(400).json({
        success: false,
        message: "Every task must have a title.",
      });
    }

    // Mongoose required + ObjectId cast on tasks[].assignedTo
    formattedTasks.forEach((task, index) => {
      if (!task.assignedToId) {
        throw new Error(
          `Project validation failed: tasks.${index}.assignedTo: Path \`assignedTo\` is required.`,
        );
      }
      if (!isValidId(task.assignedToId)) {
        throw new Error(
          `Project validation failed: tasks.${index}.assignedTo: Cast to ObjectId failed for value "${task.assignedToId}"`,
        );
      }
    });

    // --------------------------------------
    // CREATE PROJECT
    // --------------------------------------

    const newProject = await prisma.project.create({
      data: {
        projectName: projectName.trim(),
        description: description.trim(),

        startDate: start,
        endDate: end,

        technologies: technologies
          .map((technology) => technology.trim())
          .filter(Boolean),

        status: "Active",

        createdById: req.user._id || req.user.id,

        interns: {
          create: uniqueInternIds.map((internId, position) => ({
            internId,
            position,
          })),
        },

        tasks: { create: formattedTasks },
      },
      include: projectInclude({ populateInterns: true }),
    });

    return res.status(201).json({
      success: true,
      message: "Project assigned successfully!",
      project: projectToJSON(newProject, {
        populateInterns: ["fullName", "email", "personalDetails"],
      }),
    });
  } catch (error) {
    console.error("ASSIGN PROJECT ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to assign project.",
      error: error.message,
    });
  }
});

// ==========================================
// 2. GET ALL PROJECTS FOR ADMIN
// ==========================================

project.get("/getAllProjects", userAuth, adminAuth, async (req, res) => {
  try {
    const rows = await prisma.project.findMany({
      include: projectInclude({ populateInterns: true, populateCreatedBy: true }),
      orderBy: { createdAt: "desc" },
    });

    const projects = rows.map((row) =>
      projectToJSON(row, {
        populateInterns: ["fullName", "email", "personalDetails.internId"],
        populateCreatedBy: ["fullName", "email"],
      }),
    );

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error("GET ALL PROJECTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch projects.",
    });
  }
});

project.get("/getMyProjects/:id", userAuth, async (req, res) => {
  try {
    const internId = req.params.id;
    const loggedInUserId = req.user?._id?.toString();
    const isAdmin = req.user?.role === "admin";

    // 1. Validate intern ID
    if (!isValidId(internId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid intern ID.",
      });
    }

    // 2. Authorization
    if (loggedInUserId !== internId && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized access.",
      });
    }

    // 3. Fetch assigned projects
    const rows = await prisma.project.findMany({
      where: {
        interns: { some: { internId } },
        tasks: { some: { assignedToId: internId } },
      },
      include: projectInclude({ populateInterns: true, populateCreatedBy: true }),
      orderBy: { createdAt: "desc" },
    });

    // 4. Filter intern-specific tasks
    const myProjects = rows.map((row) => {
      const projectObject = projectToJSON(row, {
        populateInterns: ["fullName", "email", "personalDetails"],
        populateCreatedBy: ["fullName", "email"],
      });

      return {
        ...projectObject,
        tasks: projectObject.tasks.filter(
          (task) => task.assignedTo?.toString() === internId.toString(),
        ),
      };
    });

    return res.status(200).json({
      success: true,
      message: "Assigned projects fetched successfully.",
      projects: myProjects,
    });
  } catch (error) {
    console.error("GET MY PROJECTS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch assigned projects.",
    });
  }
});

// Intern: mark my own task as started (or not started) before handing it in.
project.put("/updateProjectTaskProgress", userAuth, async (req, res) => {
  try {
    const { taskId, inProgress } = req.body ?? {};

    if (!isValidId(taskId) || typeof inProgress !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Invalid task.",
      });
    }

    const { count } = await prisma.projectTask.updateMany({
      where: { id: taskId, assignedToId: req.user._id, status: "Pending" },
      data: { inProgress },
    });

    if (count === 0) {
      return res.status(404).json({
        success: false,
        message: "This task cannot be updated.",
      });
    }

    return res.status(200).json({
      success: true,
      message: inProgress ? "Task started." : "Task marked as not started.",
    });
  } catch (error) {
    console.error("UPDATE PROJECT TASK PROGRESS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update the task.",
    });
  }
});

project.put("/submitProjectTask", userAuth, async (req, res) => {
  try {
    // --------------------------------------
    // 1. GET LOGGED-IN USER ID
    // --------------------------------------

    const loggedInUser = req.user;

    const internId = loggedInUser?._id || loggedInUser?.id;

    if (!internId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const internObjectId = internId.toString();

    // --------------------------------------
    // 2. GET REQUEST BODY
    // --------------------------------------

    const { projectId, taskId, repositoryUrl } = req.body;

    if (!projectId || !taskId || !repositoryUrl) {
      return res.status(400).json({
        success: false,
        message: "Project ID, Task ID and repository URL are required.",
      });
    }

    // --------------------------------------
    // 3. VALIDATE OBJECT IDS
    // --------------------------------------

    if (!isValidId(projectId) || !isValidId(taskId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project or task ID.",
      });
    }

    // --------------------------------------
    // 4. VALIDATE GITHUB URL
    // --------------------------------------

    if (typeof repositoryUrl !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid repository URL.",
      });
    }

    const cleanedUrl = repositoryUrl.trim();

    let parsedUrl;

    try {
      parsedUrl = new URL(cleanedUrl);
    } catch {
      return res.status(400).json({
        success: false,
        message: "Invalid GitHub repository URL.",
      });
    }

    const pathParts = parsedUrl.pathname.split("/").filter(Boolean);

    const validGithub =
      parsedUrl.protocol === "https:" &&
      ["github.com", "www.github.com"].includes(
        parsedUrl.hostname.toLowerCase(),
      ) &&
      pathParts.length >= 2;

    if (!validGithub) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid GitHub repository URL.",
      });
    }

    // --------------------------------------
    // 5. FETCH PROJECT
    // --------------------------------------

    const loaded = await loadProject(projectId);

    if (!loaded) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const projectData = loaded.data;

    // --------------------------------------
    // 7. VERIFY PROJECT ASSIGNMENT
    // --------------------------------------

    const isInternAssigned = projectData.internIds.some(
      (id) => id.toString() === internObjectId,
    );

    if (!isInternAssigned) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this project.",
        debug: {
          loggedInUserId: internObjectId,
          projectInternIds: projectData.internIds.map((id) => id.toString()),
        },
      });
    }

    // --------------------------------------
    // 8. FIND TASK
    // --------------------------------------

    const task = projectData.tasks.find((item) => item._id === taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found in this project.",
      });
    }

    // --------------------------------------
    // 9. VERIFY TASK ASSIGNMENT
    // --------------------------------------

    if (!task.assignedTo || task.assignedTo.toString() !== internObjectId) {
      return res.status(403).json({
        success: false,
        message: "This task is not assigned to you.",
        debug: {
          loggedInUserId: internObjectId,
          taskAssignedTo: task.assignedTo?.toString() || null,
        },
      });
    }

    // --------------------------------------
    // 10. CHECK TASK STATUS
    // --------------------------------------

    if (task.status === "Completed") {
      return res.status(400).json({
        success: false,
        message: "This task is already completed.",
      });
    }

    if (task.status === "Submitted") {
      return res.status(400).json({
        success: false,
        message: "Your submission is waiting for Admin review.",
      });
    }

    if (!["Pending", "Changes Requested"].includes(task.status)) {
      return res.status(400).json({
        success: false,
        message: "This task cannot be submitted.",
      });
    }

    // --------------------------------------
    // 11. CREATE SUBMISSION HISTORY + 12. UPDATE TASK + 13. SAVE
    // --------------------------------------

    const historyCount = task.submissionHistory?.length || 0;
    const attemptNumber = historyCount + 1;

    const submittedAt = new Date();

    const updatedTask = await prisma.$transaction(async (tx) => {
      await tx.projectTaskSubmission.create({
        data: {
          taskId: task._id,
          position: historyCount,
          attempt: attemptNumber,
          repositoryUrl: cleanedUrl,
          submittedAt,
          reviewedAt: null,
          feedback: "",
          status: "Submitted",
          score: null,
        },
      });

      const updated = await tx.projectTask.update({
        where: { id: task._id },
        data: {
          repositoryUrl: cleanedUrl,
          status: "Submitted",
          submittedAt,
          reviewedAt: null,
          reviewedById: null,
          adminFeedback: "",
          score: null,
        },
      });

      // Saving an embedded task bumped the parent project's updatedAt in Mongoose.
      await tx.project.update({
        where: { id: projectData._id },
        data: { updatedAt: new Date() },
      });

      return updated;
    });

    // --------------------------------------
    // 14. SUCCESS RESPONSE
    // --------------------------------------

    return res.status(200).json({
      success: true,
      message:
        attemptNumber === 1
          ? "Project task submitted successfully."
          : "Project task resubmitted successfully.",

      submission: {
        projectId: projectData._id,
        taskId: updatedTask.id,
        taskTitle: updatedTask.title,
        repositoryUrl: updatedTask.repositoryUrl,
        status: updatedTask.status,
        submittedAt: updatedTask.submittedAt,
        attempt: attemptNumber,
      },
    });
  } catch (error) {
    console.error("SUBMIT PROJECT TASK ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to submit project task.",
      error: error.message,
    });
  }
});

project.get(
  "/getAllSubmittedProjectTasks",
  userAuth,
  adminAuth,
  async (req, res) => {
    try {
      // 1. Fetch projects containing submitted or approved tasks
      // (approved ones are shown in the review page's History tab)
      const visibleStatuses = ["Submitted", "Completed"];

      const rows = await prisma.project.findMany({
        where: {
          tasks: {
            some: {
              status: { in: visibleStatuses },
              repositoryUrl: { not: "" },
            },
          },
        },
        include: projectInclude({
          populateInterns: true,
          populateCreatedBy: true,
          populateAssignedTo: true,
        }),
        orderBy: { updatedAt: "desc" },
      });

      const projects = rows.map((row) =>
        projectToJSON(row, {
          populateInterns: ["fullName", "email", "personalDetails"],
          populateCreatedBy: ["fullName", "email"],
          populateAssignedTo: ["fullName", "email", "personalDetails"],
        }),
      );

      const submittedTasks = [];

      for (const projectData of projects) {
        // 3. Filter submitted tasks
        const filteredTasks = projectData.tasks.filter(
          (task) =>
            visibleStatuses.includes(task.status) && task.repositoryUrl?.trim(),
        );

        for (const task of filteredTasks) {
          submittedTasks.push({
            projectId: projectData._id,
            projectName: projectData.projectName,
            projectDescription: projectData.description,
            projectStartDate: projectData.startDate,
            projectEndDate: projectData.endDate,
            technologies: projectData.technologies,
            projectType: projectData.projectType,

            taskId: task._id,
            taskTitle: task.title,
            taskDescription: task.description,
            taskStatus: task.status,

            repositoryUrl: task.repositoryUrl,
            submittedAt: task.submittedAt,
            reviewedAt: task.reviewedAt,
            adminFeedback: task.adminFeedback,
            score: task.score,

            assignedIntern: task.assignedTo,

            submissionHistory: task.submissionHistory || [],

            createdBy: projectData.createdBy,
          });
        }
      }

      // 5. Sort latest submissions first
      submittedTasks.sort(
        (a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0),
      );

      // 6. Response
      return res.status(200).json({
        success: true,
        message: "Submitted project tasks fetched successfully.",
        totalSubmissions: submittedTasks.length,
        submissions: submittedTasks,
      });
    } catch (error) {
      console.error("GET SUBMITTED PROJECT TASKS ERROR:", error);

      return res.status(500).json({
        success: false,
        message: "Unable to fetch submitted project tasks.",
        error: error.message,
      });
    }
  },
);

project.put("/reviewProjectTask", userAuth, adminAuth, async (req, res) => {
  try {
    // 1. Get admin ID
    const adminId = req.user?._id || req.user?.id;

    if (!adminId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    // 2. Get request body
    const { projectId, taskId, action, feedback, score } = req.body;

    if (!projectId || !taskId || !action) {
      return res.status(400).json({
        success: false,
        message: "Project ID, Task ID and action are required.",
      });
    }

    // 3. Validate IDs
    if (!isValidId(projectId) || !isValidId(taskId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project or task ID.",
      });
    }

    // 4. Validate action
    if (!["Completed", "Changes Requested"].includes(action)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review action.",
      });
    }

    // 5. Feedback required for changes
    if (action === "Changes Requested" && (!feedback || !feedback.trim())) {
      return res.status(400).json({
        success: false,
        message: "Feedback is required when requesting changes.",
      });
    }

    // 6. Validate optional score
    if (
      score !== undefined &&
      score !== null &&
      (typeof score !== "number" ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 10)
    ) {
      return res.status(400).json({
        success: false,
        message: "Score must be between 0 and 10.",
      });
    }

    // 7. Find project
    const loaded = await loadProject(projectId);

    if (!loaded) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const projectData = loaded.data;

    // 8. Find task
    const task = projectData.tasks.find((item) => item._id === taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found.",
      });
    }

    // 9. Check submission status
    if (task.status !== "Submitted") {
      return res.status(400).json({
        success: false,
        message: "This task is not waiting for review.",
      });
    }

    // 10. Find latest submission
    const history = task.submissionHistory || [];

    if (!history.length) {
      return res.status(400).json({
        success: false,
        message: "Submission history not found.",
      });
    }

    const latestSubmission = history[history.length - 1];

    // 11. Update submission history + 12. Update current task + 13. Save
    const reviewedAt = new Date();
    const adminFeedback = feedback?.trim() || "";
    const finalScore = score === undefined || score === null ? null : score;

    const updatedTask = await prisma.$transaction(async (tx) => {
      await tx.projectTaskSubmission.update({
        where: { id: latestSubmission._id },
        data: {
          status: action,
          feedback: adminFeedback,
          reviewedAt,
          score: finalScore,
        },
      });

      const updated = await tx.projectTask.update({
        where: { id: task._id },
        data: {
          status: action,
          adminFeedback,
          reviewedAt,
          reviewedById: adminId,
          score: finalScore,
        },
      });

      await tx.project.update({
        where: { id: projectData._id },
        data: { updatedAt: new Date() },
      });

      return updated;
    });

    return res.status(200).json({
      success: true,
      message:
        action === "Completed"
          ? "Project task approved successfully."
          : "Changes requested successfully.",

      review: {
        projectId: projectData._id,
        taskId: updatedTask.id,
        taskTitle: updatedTask.title,
        status: updatedTask.status,
        feedback: updatedTask.adminFeedback,
        score: updatedTask.score,
        reviewedAt: updatedTask.reviewedAt,
        reviewedBy: updatedTask.reviewedById,
      },
    });
  } catch (error) {
    console.error("ADMIN PROJECT REVIEW ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to review project submission.",
      error: error.message,
    });
  }
});

module.exports = project;
