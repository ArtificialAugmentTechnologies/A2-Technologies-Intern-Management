const express = require("express");

const prisma = require("../config/prisma");
const userAuth = require("../middleware/auth");
const adminAuth = require("../middleware/adminAuth");
const { isValidId } = require("../utils/ids");
const { getInternCategory } = require("../utils/internCategory");
const { getTodayDate } = require("../utils/attendanceCron");
const {
  getLatestWeekEnd,
  parseWeekEnd,
  getJoinDate,
  buildPortalData,
  cleanDetails,
  emptyDetails,
  toReportJSON,
} = require("../utils/progressReport");

const progressReport = express.Router();

const fail = (res, message, status = 400) =>
  res.status(status).json({ success: false, message });

// Reports are only made for the full time interns.
const hasReport = (user) => getInternCategory(user.internshipDuration) === "fulltime";

// Loads the intern of an admin request, or sends the error and returns null.
const loadIntern = async (req, res, weekEnd) => {
  if (!isValidId(req.params.internId)) {
    fail(res, "Invalid intern.");
    return null;
  }

  const intern = await prisma.user.findFirst({
    where: { id: req.params.internId, role: "intern" },
  });

  if (!intern) {
    fail(res, "Intern not found.", 404);
    return null;
  }
  if (!hasReport(intern)) {
    fail(res, "Reports are only made for full time interns.");
    return null;
  }
  if (getJoinDate(intern) > weekEnd) {
    fail(res, "This intern had not joined in that week.");
    return null;
  }

  return intern;
};

// -----------------------------------------
// 1. REPORTS OF ONE WEEK - ADMIN
// GET /getProgressReports?week=YYYY-MM-DD (a Saturday; default: last week)
// -----------------------------------------
progressReport.get("/getProgressReports", userAuth, adminAuth, async (req, res) => {
  try {
    const today = getTodayDate();
    const latestWeek = getLatestWeekEnd(today);
    const week = req.query.week ? parseWeekEnd(req.query.week, today) : latestWeek;
    if (!week) return fail(res, "Invalid week.");

    const [users, reports] = await Promise.all([
      prisma.user.findMany({
        where: { role: "intern" },
        orderBy: { fullName: "asc" },
      }),
      prisma.progressReport.findMany({
        where: { weekEnd: week },
        select: { internId: true, reportDate: true },
      }),
    ]);
    const reportByIntern = new Map(reports.map((row) => [row.internId, row]));

    return res.status(200).json({
      success: true,
      week,
      latestWeek,
      interns: users
        .filter((user) => hasReport(user) && getJoinDate(user) <= week)
        .map((user) => ({
          _id: user.id,
          name: user.fullName,
          internId: user.internId || "",
          domain: user.internshipDomain || "",
          college: user.collegeName || "",
          savedOn: reportByIntern.get(user.id)?.reportDate ?? null,
        })),
    });
  } catch (error) {
    console.error("GET PROGRESS REPORTS ERROR:", error);
    return fail(res, "Unable to load progress reports.", 500);
  }
});

// -----------------------------------------
// 2. ONE REPORT - ADMIN
// A saved report is returned as it was saved. Otherwise it is made from the
// portal, and the admin's part is copied from the intern's previous report.
// -----------------------------------------
progressReport.get(
  "/getProgressReport/:internId",
  userAuth,
  adminAuth,
  async (req, res) => {
    try {
      const weekEnd = parseWeekEnd(req.query.week, getTodayDate());
      if (!weekEnd) return fail(res, "Invalid week.");

      const intern = await loadIntern(req, res, weekEnd);
      if (!intern) return;

      const saved = await prisma.progressReport.findUnique({
        where: { internId_weekEnd: { internId: intern.id, weekEnd } },
      });

      if (saved) {
        return res.status(200).json({
          success: true,
          saved: true,
          copiedFrom: null,
          report: toReportJSON(saved),
        });
      }

      const [portal, previous] = await Promise.all([
        buildPortalData(intern, weekEnd),
        prisma.progressReport.findFirst({
          where: { internId: intern.id, weekEnd: { lt: weekEnd } },
          orderBy: { weekEnd: "desc" },
        }),
      ]);

      return res.status(200).json({
        success: true,
        saved: false,
        copiedFrom: previous?.weekEnd ?? null,
        report: toReportJSON({
          weekEnd,
          reportDate: getTodayDate(),
          portal,
          details: previous?.details ?? emptyDetails(),
        }),
      });
    } catch (error) {
      console.error("GET PROGRESS REPORT ERROR:", error);
      return fail(res, "Unable to load the progress report.", 500);
    }
  },
);

// -----------------------------------------
// 3. SAVE A REPORT - ADMIN
// Body: { week, details, refresh }. The portal part of an already saved report
// only changes with refresh: true, so an old report keeps what was sent.
// -----------------------------------------
progressReport.post(
  "/saveProgressReport/:internId",
  userAuth,
  adminAuth,
  async (req, res) => {
    try {
      const weekEnd = parseWeekEnd(req.body?.week, getTodayDate());
      if (!weekEnd) return fail(res, "Invalid week.");
      if (!req.body.details || typeof req.body.details !== "object") {
        return fail(res, "Report details are required.");
      }

      const intern = await loadIntern(req, res, weekEnd);
      if (!intern) return;

      const where = { internId_weekEnd: { internId: intern.id, weekEnd } };
      const existing = await prisma.progressReport.findUnique({ where });
      const data = {
        reportDate: getTodayDate(),
        details: cleanDetails(req.body.details),
        portal:
          existing && req.body.refresh !== true
            ? existing.portal
            : await buildPortalData(intern, weekEnd),
      };

      const report = await prisma.progressReport.upsert({
        where,
        create: { internId: intern.id, weekEnd, ...data },
        update: data,
      });

      return res.status(200).json({
        success: true,
        message: "Progress report saved.",
        saved: true,
        copiedFrom: null,
        report: toReportJSON(report),
      });
    } catch (error) {
      console.error("SAVE PROGRESS REPORT ERROR:", error);
      return fail(res, "Unable to save the progress report.", 500);
    }
  },
);

// -----------------------------------------
// 4. MY SAVED REPORTS - INTERN
// -----------------------------------------
progressReport.get("/getMyProgressReports", userAuth, async (req, res) => {
  try {
    const reports = await prisma.progressReport.findMany({
      where: { internId: req.user._id },
      orderBy: { weekEnd: "desc" },
    });

    return res.status(200).json({
      success: true,
      reports: reports.map(toReportJSON),
    });
  } catch (error) {
    console.error("GET MY PROGRESS REPORTS ERROR:", error);
    return fail(res, "Unable to load your progress reports.", 500);
  }
});

module.exports = progressReport;
