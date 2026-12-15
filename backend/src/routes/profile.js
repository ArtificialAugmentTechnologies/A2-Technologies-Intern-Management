const userAuth = require("../middleware/auth");
const prisma = require("../config/prisma");
const { userInclude, userToJSON, toUserData } = require("../models/user");
const { isValidId } = require("../utils/ids");
const express = require("express");
require("dotenv").config({ quiet: true });
const upload = require("../middleware/upload");
const { uploadProfilePhoto } = require("../config/cloudinary");
const profile = express.Router();

// Optional "profilePhoto" file; a wrong type or size answers 400, not 500.
const acceptProfilePhoto = (req, res, next) =>
  upload.single("profilePhoto")(req, res, (error) =>
    error
      ? res.status(400).json({ success: false, message: error.message })
      : next(),
  );

// Equivalent of User.findByIdAndUpdate(id, { $set }, { new: true }).
// Returns null when the user does not exist.
const updateUserFields = async (userId, updateFields) => {
  try {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: toUserData(updateFields),
      include: userInclude,
    });
    return userToJSON(updated);
  } catch (error) {
    if (error?.code === "P2025") return null; // record not found
    throw error;
  }
};

// GET USER PROFILE
profile.get("/getprofile", userAuth, async (req, res) => {
  try {
    const userId = req.user._id;

    const user = userToJSON(
      await prisma.user.findUnique({ where: { id: userId }, include: userInclude }),
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    console.error("Get Profile Error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

// UPDATE PERSONAL DETAILS
profile.put("/profile/personal-details", userAuth, acceptProfilePhoto, async (req, res) => {
  try {
    const userId = req.user._id;

    const { fullName, dateOfBirth, gender, phone, personalEmail, address } =
      req.body ?? {};

    // Build safe update object
    const updateFields = {};

    if (fullName !== undefined) {
      if (!fullName.trim()) {
        return res.status(400).json({
          success: false,
          message: "Full name cannot be empty",
        });
      }

      updateFields.fullName = fullName.trim();
    }

    if (dateOfBirth !== undefined) {
      if (dateOfBirth === "") {
        updateFields["personalDetails.dateOfBirth"] = null;
      } else {
        const parsedDate = new Date(dateOfBirth);

        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid date of birth",
          });
        }

        updateFields["personalDetails.dateOfBirth"] = parsedDate;
      }
    }

    if (gender !== undefined) {
      const allowedGenders = ["Male", "Female", "Other"];

      if (gender !== "" && !allowedGenders.includes(gender)) {
        return res.status(400).json({
          success: false,
          message: "Invalid gender",
        });
      }

      updateFields["personalDetails.gender"] = gender || null;
    }

    if (phone !== undefined) {
      updateFields["personalDetails.phone"] = phone.trim();
    }

    if (personalEmail !== undefined) {
      updateFields["personalDetails.personalEmail"] = personalEmail
        .trim()
        .toLowerCase();
    }

    if (address !== undefined) {
      updateFields["personalDetails.address"] = address.trim();
    }

    if (req.file) {
      const uploaded = await uploadProfilePhoto(req.file.buffer);
      updateFields["personalDetails.profilePhoto"] = uploaded.secure_url;
    }

    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No fields provided for update",
      });
    }

    const updatedUser = await updateUserFields(userId, updateFields);

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Personal details updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    // Previously referenced an undefined `axios` here, which left the
    // request hanging on any error. Now responds like the other handlers.
    console.error("Update Personal Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update personal details",
      error: error.message,
    });
  }
});

profile.put("/profile/education-details", userAuth, async (req, res) => {
  try {
    const userId = req.user._id;

    const {
      collegeName,
      degree,
      department,
      currentYear,
      currentSemester,
      graduationYear,
      cgpa,
      collegeEmail,
    } = req.body;

    const updateFields = {};

    // College Name
    if (collegeName !== undefined) {
      if (!collegeName.trim()) {
        return res.status(400).json({
          success: false,
          message: "College name cannot be empty",
        });
      }

      updateFields["educationDetails.collegeName"] = collegeName.trim();
    }

    // Degree
    if (degree !== undefined) {
      const allowedDegrees = [
        "B.E",
        "B.Tech",
        "B.Sc",
        "BCA",
        "M.E",
        "M.Tech",
        "MCA",
      ];

      // "Others" degrees are typed by the admin; keeping that value is valid.
      const savedDegree = req.user.educationDetails?.degree;

      if (!allowedDegrees.includes(degree) && degree !== savedDegree) {
        return res.status(400).json({
          success: false,
          message: "Invalid degree",
        });
      }

      updateFields["educationDetails.degree"] = degree;
    }

    // Department
    if (department !== undefined) {
      if (!department.trim()) {
        return res.status(400).json({
          success: false,
          message: "Department cannot be empty",
        });
      }

      updateFields["educationDetails.department"] = department.trim();
    }

    // Current Year
    if (currentYear !== undefined) {
      const allowedYears = [
        "1st Year",
        "2nd Year",
        "3rd Year",
        "4th Year",
        "Graduated",
      ];

      if (!allowedYears.includes(currentYear)) {
        return res.status(400).json({
          success: false,
          message: "Invalid current year",
        });
      }

      updateFields["educationDetails.currentYear"] = currentYear;
    }

    // Current Semester
    if (currentSemester !== undefined) {
      const allowedSemesters = [
        "1st Semester",
        "2nd Semester",
        "3rd Semester",
        "4th Semester",
        "5th Semester",
        "6th Semester",
        "7th Semester",
        "8th Semester",
      ];

      if (currentSemester && !allowedSemesters.includes(currentSemester)) {
        return res.status(400).json({
          success: false,
          message: "Invalid current semester",
        });
      }

      updateFields["educationDetails.currentSemester"] = currentSemester || null;
    }

    // Graduation Year
    if (graduationYear !== undefined) {
      const year = Number(graduationYear);

      if (graduationYear === null || graduationYear === "") {
        updateFields["educationDetails.graduationYear"] = null;
      } else if (!Number.isInteger(year) || year < 1990 || year > 2100) {
        return res.status(400).json({
          success: false,
          message: "Invalid graduation year",
        });
      } else {
        updateFields["educationDetails.graduationYear"] = year;
      }
    }

    // CGPA
    if (cgpa !== undefined) {
      const cgpaValue = Number(cgpa);

      if (cgpa === null || cgpa === "") {
        updateFields["educationDetails.cgpa"] = null;
      } else if (
        !Number.isFinite(cgpaValue) ||
        cgpaValue < 0 ||
        cgpaValue > 10
      ) {
        return res.status(400).json({
          success: false,
          message: "CGPA must be between 0 and 10",
        });
      } else {
        updateFields["educationDetails.cgpa"] = cgpaValue;
      }
    }

    // College Email
    if (collegeEmail !== undefined) {
      const email = collegeEmail.trim().toLowerCase();

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (email && !emailRegex.test(email)) {
        return res.status(400).json({
          success: false,
          message: "Invalid college email",
        });
      }

      updateFields["educationDetails.collegeEmail"] = email || null;
    }

    // Check empty update
    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No education details provided",
      });
    }

    // Update User
    const updatedUser = await updateUserFields(userId, updateFields);

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Education details updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    console.error("Update Education Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update education details",
      error: error.message,
    });
  }
});

profile.put("/profile/internship-details", userAuth, async (req, res) => {
  try {
    const userId = req.user._id;

    const { department, status } = req.body;

    const updateFields = {};

    // Department
    if (department !== undefined) {
      const allowedDepartments = [
        "Full Stack",
        "Frontend",
        "Backend",
        "UI/UX Design",
        "AI / ML",
        "DevOps",
      ];

      if (!allowedDepartments.includes(department)) {
        return res.status(400).json({
          success: false,
          message: "Invalid department",
        });
      }

      updateFields["internshipDetails.department"] = department;
    }

    // Internship Status
    if (status !== undefined) {
      const allowedStatus = ["Active", "Completed", "On Hold", "Terminated"];

      if (!allowedStatus.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid internship status",
        });
      }

      updateFields["internshipDetails.status"] = status;
    }

    // Check empty update
    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No internship details provided for update",
      });
    }

    // Update User
    const updatedUser = await updateUserFields(userId, updateFields);

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Internship details updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    console.error("Update Internship Details Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update internship details",
      error: error.message,
    });
  }
});

profile.put("/profile/skills", userAuth, async (req, res) => {
  try {
    const userId = req.user._id;

    const {
      programmingLanguages,
      frameworks,
      databases,
      toolsAndTechnologies,
      softSkills,
    } = req.body;

    const updateFields = {};

    // Allowed skill categories
    const skillCategories = {
      programmingLanguages,
      frameworks,
      databases,
      toolsAndTechnologies,
      softSkills,
    };

    // Validate each category
    for (const [category, skills] of Object.entries(skillCategories)) {
      if (skills === undefined) continue;

      // Check array
      if (!Array.isArray(skills)) {
        return res.status(400).json({
          success: false,
          message: `${category} must be an array`,
        });
      }

      // Validate individual skills
      if (skills.some((skill) => typeof skill !== "string" || !skill.trim())) {
        return res.status(400).json({
          success: false,
          message: `Invalid skill in ${category}`,
        });
      }

      // Remove extra spaces and duplicates
      const cleanedSkills = [
        ...new Map(
          skills.map((skill) => [skill.trim().toLowerCase(), skill.trim()]),
        ).values(),
      ];

      updateFields[`skills.${category}`] = cleanedSkills;
    }

    // Check empty update
    if (Object.keys(updateFields).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No skills provided for update",
      });
    }

    // Update User
    const updatedUser = await updateUserFields(userId, updateFields);

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Skills updated successfully",
      data: updatedUser,
    });
  } catch (error) {
    console.error("Update Skills Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update skills",
      error: error.message,
    });
  }
});

profile.get("/getSingleIntern/:id", userAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const singleIntern = isValidId(id)
      ? userToJSON(
          await prisma.user.findUnique({ where: { id }, include: userInclude }),
        )
      : null;

    if (!singleIntern) {
      return res.status(404).json({
        success: false,
        message: "Intern not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Intern details fetched successfully",
      intern: singleIntern,
    });
  } catch (error) {
    console.error("GET SINGLE INTERN ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
});

module.exports = profile;
