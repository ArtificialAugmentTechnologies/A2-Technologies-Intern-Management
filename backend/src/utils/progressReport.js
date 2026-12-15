const prisma = require("../config/prisma");
const { getAttendanceStats } = require("./attendanceStats");
const { getLearningProgress } = require("./learningProgress");

// The weekly progress report sent to an intern's college has two parts:
//   portal  - read from the portal: attendance, learning, projects, interviews
//   details - filled in by the admin: skills, portfolio, GitHub, remarks
// The scores on the first page are always calculated from those two.

// Work is planned in sprints of two Mon-Sat weeks (12 working days) from here.
const SPRINT_START = "2026-12-07";
const SPRINT_DAYS = 14;

const DAY = 24 * 60 * 60 * 1000;
const indiaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const toDate = (value) => (value ? indiaDate.format(value) : null);

const addDays = (date, days) =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
const daysBetween = (from, to) => (Date.parse(to) - Date.parse(from)) / DAY;
const weekday = (date) => (new Date(date).getUTCDay() + 6) % 7; // Monday = 0
const getMonday = (date) => addDays(date, -weekday(date));

// Saturday of the latest week that is over (today counts on a Saturday).
const getLatestWeekEnd = (today) => {
  const saturday = addDays(getMonday(today), 5);
  return saturday <= today ? saturday : addDays(saturday, -7);
};

const parseWeekEnd = (value, today) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  if (Number.isNaN(Date.parse(value)) || weekday(value) !== 5) return null;
  return value <= getLatestWeekEnd(today) ? value : null;
};

const getJoinDate = (user) => toDate(user.joiningDate ?? user.createdAt);

// "Wk 1", "Wk 2" ... from the joining week, then "Sprint 1", "Sprint 2" ...
// A first week of only one or two working days is called "Onboarding".
const getPeriod = (date, joined) => {
  if (date >= SPRINT_START) {
    const number = Math.floor(daysBetween(SPRINT_START, date) / SPRINT_DAYS) + 1;
    return { label: `Sprint ${number}`, sprint: number };
  }

  const week = Math.max(
    1,
    daysBetween(getMonday(joined), getMonday(date)) / 7 + 1,
  );
  return {
    label: week === 1 && weekday(joined) >= 4 ? "Onboarding" : `Wk ${week}`,
    sprint: null,
  };
};

// 52.5 -> 52 and 53.5 -> 54, like the first reports.
const round = (value) => {
  const whole = Math.floor(value);
  if (Math.abs(value - whole - 0.5) < 1e-9) return whole + (whole % 2);
  return Math.round(value);
};
const round1 = (value) => Math.round(value * 10 + 1e-9) / 10;
const average = (values) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const getAttendance = (records, joined, weekEnd) => {
  const counted = records.filter((row) => row.attendanceDate <= weekEnd);
  const periods = new Map();

  for (const row of counted) {
    const { label, sprint } = getPeriod(row.attendanceDate, joined);
    const period = periods.get(label) ?? { label, sprint, present: 0, total: 0 };
    period.total += 1;
    if (row.status === "Present") period.present += 1;
    periods.set(label, period);
  }

  return {
    present: counted.filter((row) => row.status === "Present").length,
    total: counted.length,
    periods: [...periods.values()],
  };
};

const getProjectTaskStatus = (task) => {
  if (task.status === "Completed") return "Completed";
  return task.status === "Pending" && !task.inProgress
    ? "Not Started"
    : "In Progress";
};

const getLearning = (submissions) => {
  const modules = [];
  const courses = new Map();

  for (const submission of submissions) {
    const { assignment } = submission.task;
    const progress = getLearningProgress(submission);

    // "Module" plans list each module; a "Daily" plan is one course.
    if (assignment.assignmentType === "Module") {
      modules.push({ title: submission.task.title, progress });
    } else if (courses.has(assignment.id)) {
      courses.get(assignment.id).days.push(progress);
    } else {
      const course = { title: assignment.courseName, days: [progress] };
      courses.set(assignment.id, course);
      modules.push(course);
    }
  }

  return modules.map(({ title, progress, days }) => {
    const value = days ? Math.floor(average(days)) : progress;
    return {
      title,
      progress: value,
      status:
        value === 100 ? "Completed" : value > 0 ? "In Progress" : "Not Started",
    };
  });
};

// Everything the portal knows about an intern up to the end of that week.
const buildPortalData = async (user, weekEnd) => {
  const joined = getJoinDate(user);
  const nextDay = new Date(`${addDays(weekEnd, 1)}T00:00:00+05:30`);

  const [stats, projects, submissions, interviews] = await Promise.all([
    getAttendanceStats([user]),
    prisma.project.findMany({
      where: {
        tasks: { some: { assignedToId: user.id } },
        startDate: { lt: nextDay },
      },
      include: {
        tasks: {
          where: { assignedToId: user.id },
          orderBy: { position: "asc" },
        },
      },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    prisma.learningSubmission.findMany({
      where: {
        internId: user.id,
        task: { assignment: { startDate: { lt: nextDay } } },
      },
      include: { task: { include: { assignment: true } } },
      orderBy: [
        { task: { assignment: { createdAt: "asc" } } },
        { task: { position: "asc" } },
      ],
    }),
    prisma.mockInterview.findMany({
      where: {
        internId: user.id,
        attendance: "Present",
        weekStart: { lte: weekEnd },
      },
      orderBy: { weekStart: "asc" },
    }),
  ]);

  const ended = toDate(user.internshipEndDate);

  return {
    intern: {
      name: user.fullName,
      internId: user.internId || "",
      role: user.internshipRole || "",
      joined,
      college: user.collegeName || "",
      degree: user.degree || "",
      department: user.educationDepartment || user.internshipDepartment || "",
      year: user.currentYear || "",
      graduationYear: user.graduationYear ?? null,
    },
    periodEnd: ended && ended < weekEnd ? ended : weekEnd,
    attendance: getAttendance(stats.get(user.id).records, joined, weekEnd),
    projects: projects.map((project) => ({
      name: project.projectName,
      subtitle: [project.description, ...project.technologies]
        .filter(Boolean)
        .join(" · "),
      tasks: project.tasks.map((task) => ({
        title: task.title,
        status: getProjectTaskStatus(task),
      })),
    })),
    learning: getLearning(submissions),
    interviews: interviews.map((row, index) => {
      const { label } = getPeriod(row.weekStart < joined ? joined : row.weekStart, joined);
      return {
        name:
          index === 0 && label === "Onboarding" ? "Baseline" : `Round ${index + 1}`,
        period: label,
        focus: row.focus,
        score: round(row.score * 10),
        breakdown: row.breakdown ?? [],
      };
    }),
  };
};

// ---------------------------------------------------------------------
// DETAILS (filled in by the admin)
// ---------------------------------------------------------------------

const text = (value, max) => String(value ?? "").trim().slice(0, max);
const number = (value, max) => {
  const result = Number(value);
  return Number.isFinite(result) ? Math.min(Math.max(result, 0), max) : 0;
};
const count = (value) => Math.round(number(value, 1000000));
const list = (value, max, map) =>
  (Array.isArray(value) ? value : []).slice(0, max).map(map);
const textList = (value, max, length) =>
  list(value, max, (item) => text(item, length)).filter(Boolean);

const cleanPortfolio = (value) => ({
  status: text(value?.status, 30),
  url: text(value?.url, 120),
  items: list(value?.items, 7, (item) => ({
    label: text(item?.label, 60),
    value: text(item?.value, 30),
  })).filter((item) => item.label),
});

// Keeps only the known fields, in the known shape and length.
const cleanDetails = (details = {}) => ({
  program: text(details.program, 80),
  leaveDays: count(details.leaveDays),
  attendanceNote: text(details.attendanceNote, 220),
  skills: list(details.skills, 10, (skill) => ({
    name: text(skill?.name, 40),
    before: number(skill?.before, 10),
    now: number(skill?.now, 10),
  })).filter((skill) => skill.name),
  techBefore: textList(details.techBefore, 12, 40),
  techAdded: textList(details.techAdded, 24, 40),
  linkedin: cleanPortfolio(details.linkedin),
  naukri: cleanPortfolio(details.naukri),
  portfolioScore:
    details.portfolioScore === "" || details.portfolioScore == null
      ? null
      : Math.round(number(details.portfolioScore, 100)),
  github: {
    url: text(details.github?.url, 120),
    contributions: count(details.github?.contributions),
    commits: count(details.github?.commits),
    pullRequests: count(details.github?.pullRequests),
    repos: list(details.github?.repos, 6, (repo) => ({
      name: text(repo?.name, 40),
      stack: text(repo?.stack, 40),
      access: text(repo?.access, 40),
      commits: count(repo?.commits),
    })).filter((repo) => repo.name),
  },
  remarks: text(details.remarks, 900),
  nextFocus: textList(details.nextFocus, 6, 120),
});

const emptyDetails = () =>
  cleanDetails({
    linkedin: {
      status: "Not Started",
      items: [
        { label: "Headline & About rewritten", value: "—" },
        { label: "Experience: A² internship added", value: "—" },
        { label: "Project posts published", value: "—" },
        { label: "Connections", value: "—" },
        { label: "Skills endorsed", value: "—" },
      ],
    },
    naukri: {
      status: "Not Started",
      items: [
        { label: "Profile completeness", value: "—" },
        { label: "ATS-friendly resume uploaded", value: "—" },
        { label: "Key skills updated", value: "—" },
        { label: "Project section added", value: "—" },
        { label: "Recruiter views (30 days)", value: "—" },
      ],
    },
  });

// ---------------------------------------------------------------------
// SCORES
// ---------------------------------------------------------------------

const getRating = (overall, joined, weekEnd) => {
  if (overall >= 85) return "Excellent";
  if (overall >= 75) return "Very good · On track";
  if (overall >= 60) return "Good";
  return daysBetween(joined, weekEnd) <= 30
    ? "Early stage · Good start"
    : "Needs more focus";
};

const getScores = (portal, details, weekEnd) => {
  const { attendance, projects, learning, interviews } = portal;
  const tasks = projects.flatMap((project) => project.tasks);
  const tasksIn = (status) => tasks.filter((task) => task.status === status).length;

  const areas = [
    {
      name: "Attendance",
      weight: 15,
      score: attendance.total
        ? round((attendance.present / attendance.total) * 100)
        : null,
    },
    {
      name: "Skill growth",
      weight: 20,
      score: details.skills.length
        ? round(average(details.skills.map((skill) => skill.now)) * 10)
        : null,
    },
    {
      name: "Project delivery",
      weight: 25,
      score: tasks.length
        ? round(
            ((tasksIn("Completed") + tasksIn("In Progress") / 2) / tasks.length) * 100,
          )
        : null,
    },
    {
      name: "Learning plan",
      weight: 15,
      score: learning.length
        ? round(average(learning.map((module) => module.progress)))
        : null,
    },
    {
      name: "Mock interviews",
      weight: 15,
      score: interviews.length ? interviews[interviews.length - 1].score : null,
    },
    { name: "Portfolio", weight: 10, score: details.portfolioScore },
  ];

  // Areas without any data yet do not pull the overall score down.
  const scored = areas.filter((area) => area.score !== null);
  const weight = scored.reduce((sum, area) => sum + area.weight, 0);
  const overall = weight
    ? round(scored.reduce((sum, area) => sum + area.score * area.weight, 0) / weight)
    : 0;

  return {
    areas,
    overall,
    rating: getRating(overall, portal.intern.joined, weekEnd),
    skillsBefore: details.skills.length
      ? round1(average(details.skills.map((skill) => skill.before)))
      : 0,
    skillsNow: details.skills.length
      ? round1(average(details.skills.map((skill) => skill.now)))
      : 0,
  };
};

// "7-19 Dec" of the sprint that runs at the end of this week.
const getSprint = (weekEnd) => {
  if (weekEnd < SPRINT_START) return null;
  const { sprint } = getPeriod(weekEnd, weekEnd);
  const start = addDays(SPRINT_START, (sprint - 1) * SPRINT_DAYS);
  return { number: sprint, start, end: addDays(start, SPRINT_DAYS - 2) };
};

const toReportJSON = ({ weekEnd, reportDate, portal, details }) => ({
  weekEnd,
  reportDate,
  // The last digits of the intern ID number the report.
  reference: `A2T/INT/PR/${reportDate.slice(0, 7)}/${portal.intern.internId.match(/\d{1,3}$/)?.[0].padStart(3, "0") ?? "000"}`,
  sprint: getSprint(weekEnd),
  ...portal,
  details,
  scores: getScores(portal, details, weekEnd),
});

module.exports = {
  addDays,
  getLatestWeekEnd,
  parseWeekEnd,
  getJoinDate,
  buildPortalData,
  cleanDetails,
  emptyDetails,
  toReportJSON,
};
