const express = require("express");

const prisma = require("../config/prisma");
const userAuth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");
const {
  INTERN_CATEGORIES,
  CATEGORY_IDS,
  getInternCategory,
} = require("../utils/internCategory");
const { getAttendanceStats } = require("../utils/attendanceStats");
const { getLearningProgress } = require("../utils/learningProgress");

const dashboard = express.Router();

const percent = (part, total) => (total ? Math.round((part / total) * 100) : 0);

// ==========================================
// PER-INTERN LEARNING SUMMARY
// One learning "unit" = one learning task assigned to the intern
// (= one row in learning_submissions for that intern).
// ==========================================
const summarizeLearning = (submissions) => {
  const total = submissions.length;
  const verified = submissions.filter((s) => s.status === "Verified").length;
  const awaitingReview = submissions.filter((s) => s.status === "Submitted").length;
  const changesRequested = submissions.filter((s) => s.status === "Changes Requested").length;
  const notSubmitted = submissions.filter((s) => s.status === "Not Submitted").length;

  return {
    total,
    verified,
    awaitingReview,
    changesRequested,
    notSubmitted,
    percentage: total
      ? Math.round(
          submissions.reduce(
            (sum, submission) => sum + getLearningProgress(submission),
            0,
          ) / total,
        )
      : 0,
    enrolled: total > 0,
    // Completed learning: every assigned task verified by the admin.
    completed: total > 0 && verified === total,
    // Submitted completed work: every assigned task handed in
    // (awaiting review or already verified).
    submittedAll: total > 0 && verified + awaitingReview === total,
  };
};

// Latest of the given dates, ignoring empty ones (null when there is none).
const getLatest = (dates) =>
  dates.reduce((latest, date) => (date && (!latest || date > latest) ? date : latest), null);

// The "Submission" column of both dashboard tables, with the dates used to
// list the newest assigned or submitted work first. Work counts as assigned on
// the day its timeline starts.
const getSubmission = (rows, startDates) => {
  const has = (status) => rows.some((row) => row.status === status);
  const isOpen = rows.some((row) => !["Submitted", "Verified", "Completed"].includes(row.status));
  const submittedAt = getLatest(rows.map((row) => row.submittedAt));
  return {
    status:
      has("Submitted") || (rows.length > 0 && !isOpen)
        ? "Submitted"
        : has("Changes Requested")
          ? "Changes requested"
          : "Yet to submit",
    submittedAt,
    latestAt: getLatest([submittedAt, ...startDates]),
  };
};

// ==========================================
// GET DASHBOARD STATISTICS (ADMIN)
// GET /getDashboardStats?category=overall|fulltime|45days|15days|4days
// ==========================================
dashboard.get("/getDashboardStats", userAuth, adminAuth, async (req, res) => {
  try {
    const category = String(req.query.category || "overall");

    if (category !== "overall" && !CATEGORY_IDS.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid intern category.",
      });
    }

    // ----------------------------------------
    // 1. LOAD DATA (existing tables only)
    // ----------------------------------------
    const [users, submissions, projects] = await Promise.all([
      prisma.user.findMany({
        where: { role: "intern" },
        include: { documents: { orderBy: { position: "asc" } } },
        orderBy: { fullName: "asc" },
      }),
      prisma.learningSubmission.findMany({
        where: { intern: { role: "intern" } },
        include: {
          task: {
            select: {
              id: true,
              dayNumber: true,
              title: true,
              assignment: {
                select: {
                  id: true,
                  courseName: true,
                  startDate: true,
                  endDate: true,
                },
              },
            },
          },
        },
      }),
      prisma.project.findMany({
        include: {
          interns: { select: { internId: true } },
          tasks: { orderBy: { position: "asc" } },
        },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    // ----------------------------------------
    // 2. CATEGORY COUNTS (always for all categories)
    // ----------------------------------------
    const internCategory = new Map(
      users.map((user) => [user.id, getInternCategory(user.internshipDuration)]),
    );

    const categories = INTERN_CATEGORIES.map((item) => ({
      id: item.id,
      title: item.title,
      count: users.filter((user) => internCategory.get(user.id) === item.id).length,
    }));

    // ----------------------------------------
    // 3. INTERNS IN THE SELECTED FILTER
    // ----------------------------------------
    const scopedUsers =
      category === "overall"
        ? // Overall = the four internship types; any other duration is not counted.
          users.filter((user) => internCategory.get(user.id))
        : users.filter((user) => internCategory.get(user.id) === category);
    const scopedIds = new Set(scopedUsers.map((user) => user.id));

    // Learning submissions grouped by intern
    const submissionsByIntern = new Map();
    for (const submission of submissions) {
      if (!scopedIds.has(submission.internId)) continue;
      if (!submissionsByIntern.has(submission.internId)) {
        submissionsByIntern.set(submission.internId, []);
      }
      submissionsByIntern.get(submission.internId).push(submission);
    }

    const attendanceByIntern = await getAttendanceStats(scopedUsers);

    // ----------------------------------------
    // 4. LEARNING STATISTICS
    // ----------------------------------------
    const learningByIntern = new Map(
      scopedUsers.map((user) => [
        user.id,
        summarizeLearning(submissionsByIntern.get(user.id) || []),
      ]),
    );
    const learningSummaries = [...learningByIntern.values()];
    const enrolled = learningSummaries.filter((s) => s.enrolled);

    const learning = {
      totalInterns: scopedUsers.length,
      enrolled: enrolled.length,
      notEnrolled: scopedUsers.length - enrolled.length,
      currentlyLearning: enrolled.filter((s) => !s.completed).length,
      completed: enrolled.filter((s) => s.completed).length,
      submittedWork: enrolled.filter((s) => s.submittedAll).length,
      yetToSubmit: enrolled.filter((s) => !s.submittedAll).length,
      averageProgress: enrolled.length
        ? Math.round(enrolled.reduce((sum, s) => sum + s.percentage, 0) / enrolled.length)
        : 0,
      tasks: {
        total: learningSummaries.reduce((sum, s) => sum + s.total, 0),
        verified: learningSummaries.reduce((sum, s) => sum + s.verified, 0),
        awaitingReview: learningSummaries.reduce((sum, s) => sum + s.awaitingReview, 0),
        changesRequested: learningSummaries.reduce((sum, s) => sum + s.changesRequested, 0),
        notSubmitted: learningSummaries.reduce((sum, s) => sum + s.notSubmitted, 0),
      },
    };

    // ----------------------------------------
    // 5. PROJECT STATISTICS
    // A project counts for the filter when at least one of its interns is in
    // the filter; its status is judged only on the tasks assigned to those
    // interns. Each project is counted once (no duplicate counting).
    // ----------------------------------------
    const projectSummaries = [];
    for (const project of projects) {
      const isAssigned = project.interns.some((row) => scopedIds.has(row.internId));
      if (!isAssigned) continue;

      const scopedTasks = project.tasks.filter((task) => scopedIds.has(task.assignedToId));
      const count = (status) => scopedTasks.filter((task) => task.status === status).length;
      const completedTasks = count("Completed");
      const submittedTasks = count("Submitted");

      projectSummaries.push({
        project,
        scopedTasks,
        completedTasks,
        submittedTasks,
        changesRequestedTasks: count("Changes Requested"),
        pendingTasks: count("Pending"),
        completed: scopedTasks.length > 0 && completedTasks === scopedTasks.length,
        submitted:
          scopedTasks.length > 0 && completedTasks + submittedTasks === scopedTasks.length,
      });
    }

    const projectStats = {
      totalAssigned: projectSummaries.length,
      inProgress: projectSummaries.filter((p) => !p.completed).length,
      completed: projectSummaries.filter((p) => p.completed).length,
      submitted: projectSummaries.filter((p) => p.submitted).length,
      awaitingReview: projectSummaries.filter((p) => p.submitted && !p.completed).length,
      pendingSubmission: projectSummaries.filter((p) => !p.submitted).length,
      tasks: {
        total: projectSummaries.reduce((sum, p) => sum + p.scopedTasks.length, 0),
        completed: projectSummaries.reduce((sum, p) => sum + p.completedTasks, 0),
        awaitingReview: projectSummaries.reduce((sum, p) => sum + p.submittedTasks, 0),
        changesRequested: projectSummaries.reduce((sum, p) => sum + p.changesRequestedTasks, 0),
        pending: projectSummaries.reduce((sum, p) => sum + p.pendingTasks, 0),
      },
      // One row per intern and project, newest assigned or submitted work first.
      list: projectSummaries
        .flatMap(({ project, scopedTasks }) =>
          project.interns
            .filter((row) => scopedIds.has(row.internId))
            .map(({ internId }) => {
              const tasks = scopedTasks.filter((task) => task.assignedToId === internId);
              const completedTasks = tasks.filter((task) => task.status === "Completed").length;

              return {
                internId,
                projectName: project.projectName,
                startDate: project.startDate,
                endDate: project.endDate,
                totalTasks: tasks.length,
                completedTasks,
                progress: percent(completedTasks, tasks.length),
                submission: getSubmission(tasks, [project.startDate]),
              };
            }),
        )
        .sort((a, b) => b.submission.latestAt - a.submission.latestAt),
    };

    // ----------------------------------------
    // 6. PER-INTERN DETAILS (for the member list / profile view)
    // ----------------------------------------
    const interns = scopedUsers.map((user) => {
      const learningSummary = learningByIntern.get(user.id);
      const ownSubmissions = (submissionsByIntern.get(user.id) || []).slice().sort(
        (a, b) =>
          a.task.assignment.courseName.localeCompare(b.task.assignment.courseName) ||
          a.task.dayNumber - b.task.dayNumber,
      );
      const attendanceStats = attendanceByIntern.get(user.id);
      const assignments = ownSubmissions.map((submission) => submission.task.assignment);

      const ownProjects = projects
        .filter((project) => project.interns.some((row) => row.internId === user.id))
        .map((project) => {
          const tasks = project.tasks.filter((task) => task.assignedToId === user.id);
          const completedCount = tasks.filter((task) => task.status === "Completed").length;
          const latest = tasks
            .filter((task) => task.submittedAt)
            .sort((a, b) => b.submittedAt - a.submittedAt)[0];

          return {
            title: project.projectName,
            description: project.description,
            technologies: project.technologies,
            githubUrl: latest?.repositoryUrl || "",
            status:
              tasks.length > 0 && completedCount === tasks.length ? "Completed" : "In Progress",
            feedback:
              tasks.map((task) => task.adminFeedback).filter(Boolean).pop() || "",
            tasks: tasks.map((task) => ({
              title: task.title,
              status:
                task.status === "Pending" && task.inProgress
                  ? "In Progress"
                  : task.status,
            })),
          };
        });

      return {
        _id: user.id,
        name: user.fullName,
        internId: user.internId || "",
        email: user.email,
        phone: user.phone || "",
        profilePhoto: user.profilePhoto || "",
        category: internCategory.get(user.id),
        status: user.internshipStatus || "Active",
        isActive: user.isActive,
        joiningDate: user.joiningDate,
        college: user.collegeName || "",
        degree: user.degree || "",
        department: user.internshipDepartment || user.educationDepartment || "",
        graduationYear: user.graduationYear ?? null,
        domain: user.internshipDomain || "",
        cgpa: user.cgpa ?? null,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender || "",
        address: user.address || "",
        internshipStart: user.joiningDate,
        internshipEnd: user.internshipEndDate,
        duration: user.internshipDuration || "",
        mentor: user.mentorName || "",
        skills: [
          ...user.programmingLanguages,
          ...user.frameworks,
          ...user.databases,
          ...user.toolsAndTechnologies,
          ...user.softSkills,
        ],
        projects: ownProjects.map((project) => project.title),
        attendance: {
          present: attendanceStats.present,
          absent: attendanceStats.absent,
          percentage: attendanceStats.percentage,
        },
        learning: {
          completed: learningSummary.verified,
          total: learningSummary.total,
          percentage: learningSummary.percentage,
          status: !learningSummary.enrolled
            ? "Not Enrolled"
            : learningSummary.completed
              ? "Completed"
              : "Learning",
          startDate: assignments.map((item) => item.startDate).sort((a, b) => a - b)[0] ?? null,
          endDate: getLatest(assignments.map((item) => item.endDate)),
          submission: getSubmission(
            ownSubmissions,
            assignments.map((item) => item.startDate),
          ),
        },
        learningDays: ownSubmissions.map((submission, index) => ({
          day: index + 1,
          topic: `${submission.task.title} (${submission.task.assignment.courseName} · Day ${submission.task.dayNumber})`,
          status: submission.status === "Verified" ? "Completed" : "Pending",
        })),
        tasks: ownSubmissions.map((submission) => ({
          title: submission.task.title,
          status:
            submission.status === "Verified"
              ? "Completed"
              : submission.status === "Changes Requested"
                ? "Rejected"
                : "Pending",
          submissionStatus: submission.status,
          submittedAt: submission.submittedAt,
          feedback: submission.adminFeedback || "",
        })),
        projectDetails: ownProjects,
        documents: user.documents.map((document) => document.documentName),
      };
    });

    // ----------------------------------------
    // 7. RESPONSE
    // ----------------------------------------
    return res.status(200).json({
      success: true,
      category,
      categories,
      overview: {
        totalInterns: scopedUsers.length,
        activeInterns: scopedUsers.filter((user) => user.isActive).length,
        inactiveAccounts: scopedUsers.filter((user) => !user.isActive).length,
      },
      learning,
      projects: projectStats,
      interns,
    });
  } catch (error) {
    console.error("GET DASHBOARD STATS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard statistics.",
      error: error.message,
    });
  }
});

// ==========================================
// ADMIN NOTIFICATIONS
// Work interns have handed in that is waiting for review. Built from the
// existing submission records, so an item disappears once it is reviewed.
// ==========================================
dashboard.get("/getAdminNotifications", userAuth, adminAuth, async (req, res) => {
  try {
    const [learning, projectTasks] = await Promise.all([
      prisma.learningSubmission.findMany({
        where: { status: "Submitted", repositoryUrl: { not: "" }, internId: { not: null } },
        select: {
          id: true,
          internId: true,
          submittedAt: true,
          intern: { select: { fullName: true } },
          task: {
            select: {
              dayNumber: true,
              title: true,
              assignment: { select: { courseName: true } },
            },
          },
        },
      }),
      prisma.projectTask.findMany({
        where: { status: "Submitted", repositoryUrl: { not: "" }, assignedToId: { not: null } },
        select: {
          id: true,
          projectId: true,
          assignedToId: true,
          title: true,
          submittedAt: true,
          assignedTo: { select: { fullName: true } },
          project: { select: { projectName: true } },
        },
      }),
    ]);

    const notifications = [
      ...learning.map((row) => ({
        id: `learning-${row.id}`,
        type: "learning",
        internId: row.internId,
        internName: row.intern.fullName,
        title: row.task.assignment.courseName,
        detail: `Day ${row.task.dayNumber}: ${row.task.title}`,
        submittedAt: row.submittedAt,
        link: `/manage-learning?submission=${row.id}`,
      })),
      ...projectTasks.map((row) => ({
        id: `project-${row.id}`,
        type: "project",
        internId: row.assignedToId,
        internName: row.assignedTo.fullName,
        title: row.project.projectName,
        detail: row.title,
        submittedAt: row.submittedAt,
        link: `/manage-project?submission=${row.projectId}_${row.id}`,
      })),
    ].sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));

    return res.status(200).json({
      success: true,
      // Number of interns (not items): one intern with two submissions counts once.
      internCount: new Set(notifications.map((item) => item.internId)).size,
      notifications,
    });
  } catch (error) {
    console.error("GET ADMIN NOTIFICATIONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch notifications.",
    });
  }
});

module.exports = dashboard;
