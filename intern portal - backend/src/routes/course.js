const mongoose = require("mongoose");
const express = require("express");

const Course = require("../models/course");
const Sprint = require("../models/sprint");
const Lesson = require("../models/lesson");
// const Enrollment = require("../models/enrollment.model");

const userAuth = require("../middleware/auth");

const course = express.Router();

course.get("/getAllCourses", userAuth, async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 }).lean();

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

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const courseData = await Course.findById(id).lean();

    if (!courseData) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const [sprints, enrollment] = await Promise.all([
      Sprint.find({ courseId: id }).sort({ sprintNumber: 1 }).lean(),

      Enrollment.findOne({
        courseId: id,
        internId: req.user._id,
      }).lean(),
    ]);

    return res.status(200).json({
      success: true,
      course: {
        ...courseData,
        sprints,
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

    console.log(req.user);

    if (!title || !description || !category || !duration || !level || !type) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    const newCourse = await Course.create({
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
    });

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      course: newCourse,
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

    if (!mongoose.isValidObjectId(id)) {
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

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    const updatedCourse = await Course.findByIdAndUpdate(
      id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!updatedCourse) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course updated successfully",
      course: updatedCourse,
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

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const courseData = await Course.findById(id);

    if (!courseData) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const [lessons, enrollment] = await Promise.all([
      Lesson.find({ courseId: id })
        .populate("sprintId", "sprintNumber title")
        .sort({ day: 1 })
        .lean(),

      Enrollment.findOne({
        courseId: id,
        internId: req.user._id,
      }).lean(),
    ]);

    const completedSet = new Set(
      (enrollment?.completedLessons || []).map((lessonId) =>
        lessonId.toString(),
      ),
    );

    const result = lessons.map((lesson) => ({
      ...lesson,
      completed: completedSet.has(lesson._id.toString()),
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

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lesson ID",
      });
    }

    const lesson = await Lesson.findById(id);

    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: "Lesson not found",
      });
    }

    const courseId = lesson.courseId;

    const totalLessons = await Lesson.countDocuments({
      courseId,
    });

    if (totalLessons === 0) {
      return res.status(400).json({
        success: false,
        message: "No lessons available",
      });
    }

    const enrollment = await Enrollment.findOne({
      internId,
      courseId,
    });

    if (!enrollment) {
      return res.status(403).json({
        success: false,
        message: "You are not enrolled in this course",
      });
    }

    const alreadyCompleted = enrollment.completedLessons.some(
      (lessonId) => lessonId.toString() === id,
    );

    if (!alreadyCompleted) {
      enrollment.completedLessons.push(lesson._id);
    }

    const completedCount = enrollment.completedLessons.length;

    const progress = Math.min(
      100,
      Math.round((completedCount / totalLessons) * 100),
    );

    enrollment.progress = progress;

    enrollment.status = progress === 100 ? "Completed" : "In Progress";

    enrollment.completedAt =
      progress === 100 ? enrollment.completedAt || new Date() : null;

    await enrollment.save();

    return res.status(200).json({
      success: true,
      message: alreadyCompleted
        ? "Lesson already completed"
        : "Lesson completed successfully",
      progress,
      completedLessons: completedCount,
      totalLessons,
      status: enrollment.status,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = course;
