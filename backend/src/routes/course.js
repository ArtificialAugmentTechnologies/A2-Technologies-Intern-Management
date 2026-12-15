const express = require("express");

const prisma = require("../config/prisma");
const { courseToJSON } = require("../models/course");
const { sprintToJSON } = require("../models/sprint");
const { lessonToJSON } = require("../models/lesson");
const { isValidId } = require("../utils/ids");

const userAuth = require("../middleware/auth");

const course = express.Router();

// NOTE: The original code referenced an `Enrollment` model that was never
// created (its require was commented out and no `enrollments` collection
// exists in MongoDB). Enrollment lookups therefore resolve to "no enrollment",
// which the handlers below already treat as progress 0 / "Upcoming".
const findEnrollment = async () => null;

course.get("/getAllCourses", userAuth, async (req, res) => {
  try {
    const courses = (
      await prisma.course.findMany({ orderBy: { createdAt: "desc" } })
    ).map(courseToJSON);

    return res.status(200).json({
      success: true,
      message: "All courses fetched successfully",
      totalCourses: courses.length,
      courses,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// 2. GET COURSE DETAILS
course.get("/getCourseDetails/:id", userAuth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const courseData = await prisma.course.findUnique({ where: { id } });

    if (!courseData) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const [sprints, enrollment] = await Promise.all([
      prisma.sprint.findMany({
        where: { courseId: id },
        orderBy: { sprintNumber: "asc" },
      }),

      findEnrollment(id, req.user._id),
    ]);

    return res.status(200).json({
      success: true,
      course: {
        ...courseToJSON(courseData),
        sprints: sprints.map(sprintToJSON),
        progress: enrollment?.progress || 0,
        enrollmentStatus: enrollment?.status || "Upcoming",
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// 3. CREATE COURSE
course.post("/createCourse", userAuth, async (req, res) => {
  try {
    if (req.user.role != "admin")
      return res
        .status(403)
        .json({ success: false, message: "only admin can access the page" });
    const {
      title,
      description,
      category,
      duration,
      level,
      type,
      totalSprints,
      icon,
      gradient,
      accent,
    } = req.body;

    if (!title || !description || !category || !duration || !level || !type) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    const numericDuration = Number(duration);

    if (!Number.isFinite(numericDuration)) {
      return res.status(400).json({
        success: false,
        message: "Duration must be a number",
      });
    }

    const newCourse = await prisma.course.create({
      data: {
        title: String(title).trim(),
        description,
        category,
        duration: numericDuration,
        level,
        type,
        ...(totalSprints !== undefined && totalSprints !== null && totalSprints !== ""
          ? { totalSprints: Number(totalSprints) }
          : {}),
        icon,
        gradient,
        accent,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      course: courseToJSON(newCourse),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// 4. UPDATE COURSE
course.patch("/updateCourse/:id", userAuth, async (req, res) => {
  try {
    if (req.user.role != "admin")
      return res
        .status(403)
        .json({ success: false, message: "only admin can access the page" });
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const allowedFields = [
      "title",
      "description",
      "category",
      "duration",
      "level",
      "type",
      "totalSprints",
      "status",
      "icon",
      "gradient",
      "accent",
    ];

    const numericFields = new Set(["duration", "totalSprints"]);

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = numericFields.has(field)
          ? Number(req.body[field])
          : req.body[field];
      }
    });

    if (typeof updates.title === "string") updates.title = updates.title.trim();

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const existing = await prisma.course.findUnique({ where: { id } });

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const updatedCourse = await prisma.course.update({
      where: { id },
      data: updates,
    });

    return res.status(200).json({
      success: true,
      message: "Course updated successfully",
      course: courseToJSON(updatedCourse),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// 5. GET DAILY LESSONS
course.get("/getCourseLessons/:id", userAuth, async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const courseData = await prisma.course.findUnique({ where: { id } });

    if (!courseData) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const [lessons, enrollment] = await Promise.all([
      prisma.lesson.findMany({
        where: { courseId: id },
        include: { sprint: { select: { id: true, sprintNumber: true, title: true } } },
        orderBy: { day: "asc" },
      }),

      findEnrollment(id, req.user._id),
    ]);

    const completedSet = new Set(
      (enrollment?.completedLessons || []).map((lessonId) =>
        lessonId.toString(),
      ),
    );

    const result = lessons.map((lesson) => ({
      ...lessonToJSON(lesson),
      completed: completedSet.has(lesson.id),
    }));

    return res.status(200).json({
      success: true,
      lessons: result,
      completedDays: completedSet.size,
      totalDays: lessons.length,
      progress: enrollment?.progress || 0,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// 6. COMPLETE LESSON
course.patch("/completeLesson/:id", userAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const internId = req.user._id;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lesson ID",
      });
    }

    const lesson = await prisma.lesson.findUnique({ where: { id } });

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found",
      });
    }

    const courseId = lesson.courseId;

    const totalLessons = await prisma.lesson.count({
      where: { courseId },
    });

    if (totalLessons === 0) {
      return res.status(400).json({
        success: false,
        message: "No lessons available",
      });
    }

    const enrollment = await findEnrollment(courseId, internId);

    // No enrollment model exists, so this is always the outcome.
    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course",
      });
    }

    return res.status(501).json({
      success: false,
      message: "Course enrollment is not implemented",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = course;
