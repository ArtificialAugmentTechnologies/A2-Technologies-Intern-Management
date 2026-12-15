// Demo interns for the 4 Days, 15 Days and 45 Days types (two of each), with
// attendance, learning, projects, mock interviews and a progress report.
//   node scripts/dummy-interns.js add
//   node scripts/dummy-interns.js remove     deletes only the demo data
//
// Every demo row is tagged legacy = {"dummy": true}, every name ends in "(Demo)"
// and the example.com addresses cannot sign in with Google.
const path = require("path");
const backend = path.join(__dirname, "..", "backend");
require(path.join(backend, "node_modules", "dotenv")).config({
  path: path.join(backend, ".env"),
  quiet: true,
});

const prisma = require("../backend/src/config/prisma");
const {
  buildPortalData,
  cleanDetails,
  emptyDetails,
} = require("../backend/src/utils/progressReport");
const { createIntern } = require("./lib/create-intern");

const TAG = { dummy: true };
const WEEK_END = "2026-12-12";
const REPORT_DATE = "2026-12-14";

const ROLES = {
  DA: "Data Analyst Intern",
  DE: "Data Engineer Intern",
  PP: "Power Platform Developer Intern",
  FDE: "AI Full Stack Engineer Intern",
};

// modules: progress in order; tasks: C(ompleted), P(rogress), N(ot started)
const TRACKS = {
  DA: {
    modules: ["Excel for analysis", "SQL basics", "Power BI dashboards", "Python with Pandas", "Data storytelling"],
    project: ["Sales Insights Dashboard", ["Power BI", "SQL"]],
    tasks: ["Clean the sales data", "Build the KPI page", "Add monthly trends", "Present the findings"],
    skills: ["Excel", "SQL", "Power BI", "Python", "Communication"],
  },
  DE: {
    modules: ["SQL joins and CTEs", "Python for data", "ETL pipelines", "Azure Blob Storage", "Data quality checks"],
    project: ["Retail Data Pipeline", ["Python", "Azure", "SQL"]],
    tasks: ["Read the source files", "Load the staging tables", "Transform the sales data", "Schedule the pipeline"],
    skills: ["SQL", "Python", "ETL", "Cloud (Azure)", "Communication"],
  },
  PP: {
    modules: ["Power Apps basics", "Power Automate flows", "Dataverse tables", "Copilot Studio", "Power BI basics"],
    project: ["Leave Request App", ["Power Apps", "Power Automate"]],
    tasks: ["Design the request form", "Create the approval flow", "Add the manager screen", "Test with sample users"],
    skills: ["Power Apps", "Power Automate", "Dataverse", "Problem Solving", "Communication"],
  },
  FDE: {
    modules: ["Git & GitHub workflow", "React.js essentials", "REST APIs", "Prompt engineering", "RAG basics"],
    project: ["Support Chat Assistant", ["React", "FastAPI"]],
    tasks: ["Build the chat screen", "Create the chat API", "Connect the AI model", "Deploy the demo"],
    skills: ["React.js", "Python", "REST APIs", "Prompt Engineering", "Communication"],
  },
};
const TASK_STATUS = { C: "Completed", P: "In Progress", N: "Not Started" };

// [name, type, domain, joined, end, absent days, module progress, tasks, interview /10, skill before, skill now]
const INTERNS = [
  ["Arun Kumar", "4 Days Internship", "DA", "2026-12-07", "2026-12-10", [], [100, 100, 60, 0, 0], "CCPN", 6.5, 3, 5],
  ["Divya Raj", "4 Days Internship", "PP", "2026-12-09", "2026-12-12", ["2026-12-11"], [100, 50, 0, 0, 0], "CPNN", 5.5, 2, 4],
  ["Praveen M", "15 Days Internship", "DE", "2026-12-01", "2026-12-17", ["2026-12-04"], [100, 100, 50, 20, 0], "CCPN", 6.8, 3, 6],
  ["Sneha R", "15 Days Internship", "FDE", "2026-12-03", "2026-12-19", [], [100, 70, 40, 0, 0], "CPPN", 6.2, 3, 5],
  ["Vignesh S", "45 Days Internship", "DA", "2026-11-02", "2026-12-23", ["2026-11-13", "2026-12-02"], [100, 100, 100, 70, 40], "CCCP", 7.8, 3, 7],
  ["Meena K", "45 Days Internship", "FDE", "2026-11-16", "2027-01-06", ["2026-11-27"], [100, 100, 60, 30, 0], "CCPN", 7.1, 2, 6],
];

const toSpec = ([name, type, domain, joined, end, absent, progress, tasks, score, before, now], index) => {
  const track = TRACKS[domain];
  const code = type.split(" ")[0];
  const [projectName, technologies] = track.project;

  return {
    user: {
      fullName: `${name} (Demo)`,
      email: `${name.toLowerCase().replace(/\W+/g, ".")}.demo@example.com`,
      internId: `DEMO-${code}D-${domain}-90${index + 1}`,
      phone: `900000000${index + 1}`,
      internshipDuration: type,
      internshipDomain: domain,
      internshipRole: ROLES[domain],
      internshipType: "Online",
      internshipStatus: end <= WEEK_END ? "Completed" : "Active",
      collegeName: "Demo College of Engineering, Salem",
      degree: "B.E",
      educationDepartment: "CSE",
      currentYear: "3rd Year",
      toolsAndTechnologies: technologies,
    },
    joined,
    endDate: end,
    planEnd: end,
    attendanceUntil: end < WEEK_END ? end : WEEK_END,
    absent,
    learning: {
      name: `${code} Days learning plan (Demo)`,
      modules: track.modules.map((title, i) => [title, progress[i]]),
    },
    projects: [
      {
        name: `${projectName} (Demo)`,
        description: "Practice project",
        technologies,
        tasks: track.tasks.map((title, i) => [title, TASK_STATUS[tasks[i]]]),
      },
    ],
    interviews: [
      {
        weekStart: "2026-12-07",
        score,
        focus: "HR + technical basics",
        feedback: "Demo feedback: good basics, practise more examples.",
        breakdown: ["Communication", "Technical basics", "Problem Solving"].map((skill) => [skill, Math.round(score)]),
      },
    ],
    details: cleanDetails({
      ...emptyDetails(),
      program: `${type} (Remote)`,
      leaveDays: absent.length,
      attendanceNote: "Demo data.",
      skills: track.skills.map((skill) => ({ name: skill, before, now })),
      techBefore: ["Excel basics", "C programming"],
      techAdded: technologies,
      portfolioScore: Math.round(score * 8),
      remarks: "This is demo data to try out the report. Do not send it to a college.",
      nextFocus: ["Finish the open learning modules", "Complete the project tasks"],
    }),
  };
};

const add = async () => {
  if (await prisma.user.count({ where: { legacy: { equals: TAG } } })) {
    throw new Error("The demo interns are already there. Use remove first.");
  }

  const specs = INTERNS.map(toSpec);
  const created = await prisma.$transaction(
    async (tx) => {
      const interns = [];
      for (const spec of specs) interns.push(await createIntern(tx, spec, { legacy: TAG }));
      return interns;
    },
    { timeout: 120000, maxWait: 15000 },
  );

  for (const [index, intern] of created.entries()) {
    await prisma.progressReport.create({
      data: {
        internId: intern.id,
        weekEnd: WEEK_END,
        reportDate: REPORT_DATE,
        portal: await buildPortalData(intern, WEEK_END),
        details: specs[index].details,
      },
    });
  }

  console.log(`${created.length} demo interns added.`);
};

const remove = async () => {
  const interns = await prisma.user.findMany({
    where: { role: "intern", legacy: { equals: TAG } },
    select: { id: true },
  });
  const internId = { in: interns.map((intern) => intern.id) };

  // Interviews and reports are deleted with the intern (ON DELETE CASCADE).
  await prisma.$transaction([
    prisma.attendance.deleteMany({ where: { internId } }),
    prisma.learningAssignment.deleteMany({ where: { legacy: { equals: TAG } } }),
    prisma.learningSubmission.deleteMany({ where: { internId } }),
    prisma.project.deleteMany({ where: { legacy: { equals: TAG } } }),
    prisma.user.deleteMany({ where: { id: internId } }),
  ]);

  console.log(`${interns.length} demo interns removed.`);
};

const run = { add, remove }[process.argv[2]];

if (!run) {
  console.error("Use: add | remove");
  process.exit(1);
}

run()
  .catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
