// Creates one intern together with attendance, learning plan, projects and mock
// interviews. `db` is the Prisma client or a transaction.
const DAY = 24 * 60 * 60 * 1000;
const at = (date) => new Date(`${date}T00:00:00Z`);

// Every Monday-Saturday date from..to (both included).
const workingDays = (from, to) => {
  const dates = [];
  for (let time = +at(from); time <= +at(to); time += DAY) {
    const day = new Date(time);
    if (day.getUTCDay() !== 0) dates.push(day.toISOString().slice(0, 10));
  }
  return dates;
};

const createIntern = async (db, spec, { adminId = null, legacy } = {}) => {
  const { joined, endDate, planEnd, attendanceUntil, absent = [] } = spec;

  const intern = await db.user.create({
    data: {
      ...spec.user,
      role: "intern",
      internshipStatus: spec.user.internshipStatus ?? "Active",
      joiningDate: at(joined),
      internshipEndDate: endDate ? at(endDate) : null,
      legacy,
    },
  });

  await db.attendance.createMany({
    data: workingDays(joined, attendanceUntil).map((date) => ({
      internId: intern.id,
      attendanceDate: date,
      status: absent.includes(date) ? "Absent" : "Present",
      // A recorded absence, unlike the "Absent" rows of the daily job.
      markedAt: absent.includes(date) ? at(date) : null,
      legacy,
    })),
  });

  await db.learningAssignment.create({
    data: {
      courseName: spec.learning.name,
      description: "Learning plan assigned by the Team Lead",
      startDate: at(joined),
      endDate: at(planEnd),
      totalDays: spec.learning.modules.length,
      assignmentType: "Module",
      assignedById: adminId,
      legacy,
      interns: { create: [{ internId: intern.id, position: 0 }] },
      tasks: {
        create: spec.learning.modules.map(([title, progress], position) => ({
          position,
          dayNumber: position + 1,
          title,
          submissions: {
            create: [
              {
                position: 0,
                internId: intern.id,
                status: progress === 100 ? "Verified" : "Not Submitted",
                progress,
              },
            ],
          },
        })),
      },
    },
  });

  for (const project of spec.projects) {
    await db.project.create({
      data: {
        projectName: project.name,
        description: project.description,
        technologies: project.technologies,
        startDate: at(joined),
        endDate: at(planEnd),
        createdById: adminId,
        legacy,
        interns: { create: [{ internId: intern.id, position: 0 }] },
        tasks: {
          // status: "Completed" | "In Progress" | "Not Started"
          create: project.tasks.map(([title, status], position) => ({
            position,
            title,
            assignedToId: intern.id,
            status: status === "Completed" ? "Completed" : "Pending",
            inProgress: status === "In Progress",
          })),
        },
      },
    });
  }

  await db.mockInterview.createMany({
    data: spec.interviews.map((interview) => ({
      feedback: "",
      ...interview,
      breakdown: interview.breakdown.map(([skill, score]) => ({ skill, score })),
      internId: intern.id,
      attendance: "Present",
    })),
  });

  return intern;
};

module.exports = { createIntern };
