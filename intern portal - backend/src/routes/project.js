const express = require("express");
const mongoose = require("mongoose");

const project = express.Router();

const Project = require("../models/project");
const User = require("../models/user");

const userAuth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");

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

    const invalidIds = internIds.some(
      (id) => !mongoose.Types.ObjectId.isValid(id),
    );

    if (invalidIds) {
      return res.status(400).json({
        success: false,
        message: "Invalid intern ID found.",
      });
    }

    const uniqueInternIds = [...new Set(internIds.map((id) => id.toString()))];

    const interns = await User.find({
      _id: { $in: uniqueInternIds },
      role: "intern",
    }).select("_id fullName email");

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

    const formattedTasks = tasks.map((task) => ({
      title: task.title?.trim(),
      description: task.description?.trim() || "",
      assignedTo: task.assignedTo,
      status: "Pending",
      repositoryUrl: "",
      submittedAt: null,
      reviewedAt: null,
      reviewedBy: null,
      adminFeedback: "",
      score: null,
      submissionHistory: [],
    }));
    const invalidTask = formattedTasks.some((task) => !task.title);

    if (invalidTask) {
      return res.status(400).json({
        success: false,
        message: "Every task must have a title.",
      });
    }

    // --------------------------------------
    // CREATE PROJECT
    // --------------------------------------

    const newProject = await Project.create({
      projectName: projectName.trim(),
      description: description.trim(),

      internIds: uniqueInternIds,

      startDate: start,
      endDate: end,

      technologies: technologies
        .map((technology) => technology.trim())
        .filter(Boolean),

      tasks: formattedTasks,

      status: "Active",

      createdBy: req.user._id || req.user.id,
    });

    const populatedProject = await Project.findById(newProject._id).populate(
      "internIds",
      "fullName email personalDetails",
    );

    return res.status(201).json({
      success: true,
      message: "Project assigned successfully!",
      project: populatedProject,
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
    const projects = await Project.find()
      .populate("internIds", "fullName email personalDetails.internId")
      .populate("createdBy", "fullName email")
      .sort({ createdAt: -1 });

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
    if (!mongoose.Types.ObjectId.isValid(internId)) {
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
    const projects = await Project.find({
      internIds: internId,
      "tasks.assignedTo": internId,
    })
      .populate("internIds", "fullName email personalDetails")
      .populate("createdBy", "fullName email")
      .sort({ createdAt: -1 });

    // 4. Filter intern-specific tasks
    const myProjects = projects.map((project) => {
      const projectObject = project.toObject();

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

project.put("/submitProjectTask", userAuth, async (req, res) => {
  try {
    // --------------------------------------
    // 1. GET LOGGED-IN USER ID
    // --------------------------------------

    const loggedInUser = req.user;

    const internId =
      loggedInUser?._id?._id || loggedInUser?._id || loggedInUser?.id;

    if (!internId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const internObjectId = new mongoose.Types.ObjectId(internId.toString());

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

    if (
      !mongoose.Types.ObjectId.isValid(projectId) ||
      !mongoose.Types.ObjectId.isValid(taskId)
    ) {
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

    const projectData = await Project.findById(projectId);

    if (!projectData) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    // --------------------------------------
    // 6. DEBUG USER AND PROJECT IDS
    // --------------------------------------

    console.log("--------------------------------");
    console.log("SUBMIT PROJECT TASK");
    console.log("Logged-in user:", internObjectId.toString());
    console.log(
      "Project intern IDs:",
      projectData.internIds.map((id) => id.toString()),
    );
    console.log("--------------------------------");

    // --------------------------------------
    // 7. VERIFY PROJECT ASSIGNMENT
    // --------------------------------------

    const isInternAssigned = projectData.internIds.some(
      (id) => id.toString() === internObjectId.toString(),
    );

    if (!isInternAssigned) {
      return res.status(403).json({
        success: false,
        message: "You are not assigned to this project.",
        debug: {
          loggedInUserId: internObjectId.toString(),
          projectInternIds: projectData.internIds.map((id) => id.toString()),
        },
      });
    }

    // --------------------------------------
    // 8. FIND TASK
    // --------------------------------------

    const task = projectData.tasks.id(taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found in this project.",
      });
    }

    // --------------------------------------
    // 9. VERIFY TASK ASSIGNMENT
    // --------------------------------------

    if (
      !task.assignedTo ||
      task.assignedTo.toString() !== internObjectId.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "This task is not assigned to you.",
        debug: {
          loggedInUserId: internObjectId.toString(),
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
    // 11. CREATE SUBMISSION HISTORY
    // --------------------------------------

    const attemptNumber = (task.submissionHistory?.length || 0) + 1;

    const submittedAt = new Date();

    task.submissionHistory.push({
      attempt: attemptNumber,
      repositoryUrl: cleanedUrl,
      submittedAt,
      reviewedAt: null,
      feedback: "",
      status: "Submitted",
      score: null,
    });

    // --------------------------------------
    // 12. UPDATE TASK
    // --------------------------------------

    task.repositoryUrl = cleanedUrl;
    task.status = "Submitted";
    task.submittedAt = submittedAt;

    task.reviewedAt = null;
    task.reviewedBy = null;
    task.adminFeedback = "";
    task.score = null;

    // --------------------------------------
    // 13. SAVE PROJECT
    // --------------------------------------

    await projectData.save();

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
        taskId: task._id,
        taskTitle: task.title,
        repositoryUrl: task.repositoryUrl,
        status: task.status,
        submittedAt: task.submittedAt,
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
      console.log("========== ADMIN SUBMISSION DEBUG ==========");
      console.log("ADMIN ID:", req.user._id.toString());
      console.log("ADMIN EMAIL:", req.user.email);

      // 1. Fetch projects containing submitted tasks
      const projects = await Project.find({
        tasks: {
          $elemMatch: {
            status: "Submitted",
            repositoryUrl: { $nin: ["", null] },
          },
        },
      })
        .populate("internIds", "fullName email personalDetails")
        .populate("createdBy", "fullName email")
        .populate("tasks.assignedTo", "fullName email personalDetails")
        .sort({ updatedAt: -1 })
        .lean();

      const submittedTasks = [];

      // 2. Debug each project's assigned interns
      for (const projectData of projects) {
        console.log("----------------------------------");
        console.log("PROJECT:", projectData.projectName);
        console.log("PROJECT ID:", projectData._id);

        console.log(
          "PROJECT INTERN IDS:",
          projectData.internIds.map((intern) => ({
            id: intern._id.toString(),
            email: intern.email,
          })),
        );

        // 3. Filter submitted tasks
        const filteredTasks = projectData.tasks.filter(
          (task) => task.status === "Submitted" && task.repositoryUrl?.trim(),
        );

        for (const task of filteredTasks) {
          console.log("TASK:", task.title);
          console.log(
            "TASK ASSIGNED INTERN:",
            task.assignedTo
              ? {
                  id: task.assignedTo._id.toString(),
                  email: task.assignedTo.email,
                }
              : null,
          );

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

            assignedIntern: task.assignedTo,

            submissionHistory: task.submissionHistory || [],

            createdBy: projectData.createdBy,
          });
        }
      }

      // 4. Fetch assigned users for debugging
      const allAssignedIds = [
        ...new Set(
          projects.flatMap((projectData) =>
            projectData.internIds.map((intern) => intern._id.toString()),
          ),
        ),
      ];

      const assignedUsers = await User.find({
        _id: { $in: allAssignedIds },
      }).select("_id email fullName");

      console.log("ALL PROJECT ASSIGNED USERS:", assignedUsers);

      // 5. Sort latest submissions first
      submittedTasks.sort(
        (a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0),
      );

      console.log("TOTAL SUBMISSIONS:", submittedTasks.length);
      console.log("============================================");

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
    if (
      !mongoose.Types.ObjectId.isValid(projectId) ||
      !mongoose.Types.ObjectId.isValid(taskId)
    ) {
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
    const projectData = await Project.findById(projectId);

    if (!projectData) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    // 8. Find task
    const task = projectData.tasks.id(taskId);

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

    // 11. Update submission history
    const reviewedAt = new Date();
    const adminFeedback = feedback?.trim() || "";

    latestSubmission.status = action;
    latestSubmission.feedback = adminFeedback;
    latestSubmission.reviewedAt = reviewedAt;

    latestSubmission.score =
      score === undefined || score === null ? null : score;

    // 12. Update current task
    task.status = action;
    task.adminFeedback = adminFeedback;
    task.reviewedAt = reviewedAt;
    task.reviewedBy = adminId;

    task.score = score === undefined || score === null ? null : score;

    // 13. Save
    await projectData.save();

    return res.status(200).json({
      success: true,
      message:
        action === "Completed"
          ? "Project task approved successfully."
          : "Changes requested successfully.",

      review: {
        projectId: projectData._id,
        taskId: task._id,
        taskTitle: task.title,
        status: task.status,
        feedback: task.adminFeedback,
        score: task.score,
        reviewedAt: task.reviewedAt,
        reviewedBy: task.reviewedBy,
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
