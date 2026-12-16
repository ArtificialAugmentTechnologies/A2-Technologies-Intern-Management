const express = require("express");
require("dotenv").config({ quiet: true });
const connectionDB = require("./config/database.js");
const prisma = require("./config/prisma.js");
const user = require("./routes/user.js");
const cors = require("cors");
const profile = require("./routes/profile.js");
const app = express();
const cookieParser = require("cookie-parser");
const task = require("./routes/task.js");
const admin = require("./routes/admin.js");
const project = require("./routes/project.js");
const course = require("./routes/course.js");
const dashboard = require("./routes/dashboard.js");
const path = require("path");
const attendance = require("./routes/attendance.js");
const mockInterview = require("./routes/mockInterview.js");
const progressReport = require("./routes/progressReport.js");

const {
  startAttendanceCron,
  createDailyAttendance,
} = require("./utils/attendanceCron.js");

const PORT = Number(process.env.PORT) || 7777;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || "http://localhost:5173";

app.use(
  cors({
    origin: FRONTEND_ORIGIN,
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/", user);
app.use("/", profile);
app.use("/", task);
app.use("/", admin);
app.use("/", project);
app.use("/", attendance);
// Course routes existed but were never mounted (AddCourse.tsx -> /createCourse returned 404).
app.use("/", course);
app.use("/", dashboard);
app.use("/", mockInterview);
app.use("/", progressReport);

// Vercel calls this once a day (vercel.json -> crons) with CRON_SECRET, because
// there is no always-running server there to do the 9 AM attendance job.
app.get("/cron/daily-attendance", async (req, res) => {
  const secret = process.env.CRON_SECRET;

  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ success: false, message: "Not allowed" });
  }

  try {
    await createDailyAttendance();
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Daily Attendance Error:", error);
    return res
      .status(500)
      .json({ success: false, message: "Daily attendance failed" });
  }
});

let server;

// Database connection
const start = () =>
  connectionDB()
    .then(() => {
      console.log("database is successfully connected to server");

      // Start Daily Attendance Cron

      startAttendanceCron();

      // Express 5 calls this callback with an error when listening fails
      // (e.g. port already in use), so only report success without an error.
      server = app.listen(PORT, (error) => {
        if (error) {
          console.error(
            `Server failed to start on port ${PORT}: ${error.message}` +
              (error.code === "EADDRINUSE"
                ? ` - another process is already using port ${PORT}. Stop it (or close the other terminal) and restart.`
                : ""),
          );
          process.exit(1);
        }
        console.log(`app is successfully connected (http://localhost:${PORT})`);
      });
    })
    .catch((error) => {
      console.error("Database connection failed:", error.message);
      process.exit(1);
    });

// Graceful shutdown (Ctrl+C / nodemon restart / process manager stop)
let shuttingDown = false;
const shutdown = async (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} received, shutting down backend...`);
  try {
    if (server) await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  } finally {
    process.exit(0);
  }
};

// On Vercel, api/index.js only loads the app; it must not start a server.
if (require.main === module) {
  start();
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

module.exports = app;
