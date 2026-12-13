const express = require("express");
const connectionDB = require("./config/database.js");
const user = require("./routes/user.js");
const cors = require("cors");
require("dotenv").config();
const profile = require("./routes/profile.js");
const app = express();
const cookieParser = require("cookie-parser");
const task = require("./routes/task.js");
const admin = require("./routes/admin.js");
const project = require("./routes/project.js");
const path = require("path");
const attendance = require("./routes/attendance.js");

const { startAttendanceCron } = require("./utils/attendanceCron.js");

app.use(
  cors({
    origin: "http://localhost:5173",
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

// Database connection
connectionDB()
  .then(() => {
    console.log("database is successfully connected to server");

    // Start Daily Attendance Cron

    startAttendanceCron();

    app.listen(7777, () => {
      console.log("app is successfully connected");
    });
  })
  .catch(console.error);
