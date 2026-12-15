const express = require("express");

const prisma = require("../config/prisma");
const userAuth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");
const { isValidId, isUniqueViolation } = require("../utils/ids");
const { getInternCategory } = require("../utils/internCategory");
const { getTodayDate } = require("../utils/attendanceCron");

const mockInterview = express.Router();

const MAX_FEEDBACK = 1000;
const MAX_FOCUS = 80;

// Optional score per skill, used in the college progress report.
// Returns null when something is wrong.
const parseBreakdown = (value) => {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > 10) return null;

  const rows = value.map((row) => ({
    skill: String(row?.skill ?? "").trim().slice(0, 40),
    score: row?.score === "" || row?.score == null ? NaN : Number(row.score),
  }));

  return rows.every((row) => row.skill && row.score >= 0 && row.score <= 10)
    ? rows
    : null;
};
const CATEGORY_DAYS = { "4days": 4, "15days": 15, "45days": 45 };

const addDays = (date, days) => {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
};

// Monday of the week a YYYY-MM-DD date belongs to.
const getMonday = (date) =>
  addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));

// A Monday, not in the future; otherwise null.
const parseWeek = (week) => {
  if (typeof week !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(week)) return null;
  if (Number.isNaN(Date.parse(week)) || getMonday(week) !== week) return null;
  return week <= getTodayDate() ? week : null;
};

const toDate = (value) => value?.toISOString().slice(0, 10);

// Is the intern with us in this week? From joining (or being added) until the
// end date; without one, 4 / 15 / 45 working days (5 a week) after joining.
const isInternInWeek = (user, week) => {
  const created = toDate(user.createdAt);
  const joined = toDate(user.joiningDate) ?? created;
  const start = joined < created ? joined : created;
  const days = CATEGORY_DAYS[getInternCategory(user.internshipDuration)];
  const end =
    toDate(user.internshipEndDate) ??
    (days ? addDays(joined, Math.ceil((days * 7) / 5)) : null);

  return start <= addDays(week, 6) && (!end || end >= week);
};

const toInterviewJSON = (row) => ({
  attendance: row.attendance,
  score: row.score,
  feedback: row.feedback,
  focus: row.focus,
  breakdown: row.breakdown ?? [],
  updatedAt: row.updatedAt,
});

// -----------------------------------------
// 1. ONE WEEK OF INTERVIEWS - ADMIN
// GET /getMockInterviews?week=YYYY-MM-DD (a Monday; default: this week)
// -----------------------------------------

mockInterview.get("/getMockInterviews", userAuth, adminAuth, async (req, res) => {
  try {
    const currentWeek = getMonday(getTodayDate());
    const week = req.query.week ? parseWeek(req.query.week) : currentWeek;

    if (!week) {
      return res.status(400).json({ success: false, message: "Invalid week." });
    }

    const [allInterns, rows, completed] = await Promise.all([
      prisma.user.findMany({
        where: { role: "intern" },
        orderBy: { fullName: "asc" },
      }),
      prisma.mockInterview.findMany({ where: { weekStart: week } }),
      prisma.mockInterview.groupBy({
        by: ["internId"],
        where: { attendance: "Present" },
        _count: true,
      }),
    ]);

    // Only the four internship types, like the dashboard.
    const interns = allInterns.filter((user) =>
      getInternCategory(user.internshipDuration),
    );
    const interviewByIntern = new Map(rows.map((row) => [row.internId, row]));
    const completedByIntern = new Map(
      completed.map((row) => [row.internId, row._count]),
    );

    // Completed interviews of all weeks, for each internship type.
    const completedByCategory = {};
    for (const user of interns) {
      const category = getInternCategory(user.internshipDuration);
      completedByCategory[category] =
        (completedByCategory[category] ?? 0) +
        (completedByIntern.get(user.id) ?? 0);
    }

    return res.status(200).json({
      success: true,
      week,
      currentWeek,
      completedByCategory,
      interns: interns
        .filter(
          (user) => interviewByIntern.has(user.id) || isInternInWeek(user, week),
        )
        .map((user) => {
          const interview = interviewByIntern.get(user.id);

          return {
            _id: user.id,
            name: user.fullName,
            internId: user.internId || "",
            category: getInternCategory(user.internshipDuration),
            domain: user.internshipDomain || "",
            completedCount: completedByIntern.get(user.id) ?? 0,
            interview: interview ? toInterviewJSON(interview) : null,
          };
        }),
    });
  } catch (error) {
    console.error("GET MOCK INTERVIEWS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to load mock interviews.",
    });
  }
});

// -----------------------------------------
// 2. SAVE AN INTERVIEW - ADMIN
// Score and feedback are given once per intern per week and never change.
// An Absent intern can still be interviewed later, so only that may be updated.
// -----------------------------------------

mockInterview.post("/saveMockInterview", userAuth, adminAuth, async (req, res) => {
  try {
    const { internId, attendance } = req.body ?? {};
    const week = parseWeek(req.body?.week);
    const isPresent = attendance === "Present";
    const score = isPresent ? Number(req.body.score) : null;
    const feedback = isPresent ? String(req.body.feedback ?? "").trim() : "";
    const focus = isPresent
      ? String(req.body.focus ?? "").trim().slice(0, MAX_FOCUS)
      : "";
    const breakdown = isPresent ? parseBreakdown(req.body.breakdown) : [];

    const fail = (message, status = 400) =>
      res.status(status).json({ success: false, message });

    if (!isValidId(internId)) return fail("Invalid intern.");
    if (!week) return fail("Invalid week.");
    if (!["Present", "Absent"].includes(attendance)) {
      return fail("Please select attendance.");
    }
    if (isPresent) {
      const given = req.body.score !== "" && req.body.score != null;
      if (!given || !Number.isFinite(score) || score < 0 || score > 10) {
        return fail("Please enter a score between 0 and 10.");
      }
      if (!feedback) return fail("Please enter feedback.");
      if (feedback.length > MAX_FEEDBACK) {
        return fail(`Feedback can be at most ${MAX_FEEDBACK} characters.`);
      }
    }

    if (!breakdown) return fail("Skill scores must be between 0 and 10.");

    const intern = await prisma.user.findFirst({
      where: { id: internId, role: "intern" },
      select: { id: true },
    });
    if (!intern) return fail("Intern not found.", 404);

    const result = {
      attendance,
      score,
      feedback,
      focus,
      breakdown,
      reviewedById: req.user._id,
    };

    const updated = await prisma.mockInterview.updateMany({
      where: { internId, weekStart: week, attendance: "Absent" },
      data: result,
    });

    if (updated.count === 0) {
      try {
        await prisma.mockInterview.create({
          data: { internId, weekStart: week, ...result },
        });
      } catch (error) {
        // (internId, weekStart) already has a completed interview
        if (isUniqueViolation(error)) {
          return fail(
            "Score and feedback were already given for this week and cannot be changed.",
            409,
          );
        }
        throw error;
      }
    }

    return res.status(200).json({
      success: true,
      message: isPresent ? "Interview completed." : "Marked as absent.",
    });
  } catch (error) {
    console.error("SAVE MOCK INTERVIEW ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to save the interview.",
    });
  }
});

module.exports = mockInterview;
