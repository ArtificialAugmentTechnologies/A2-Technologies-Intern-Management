const express = require("express");
const bcrypt = require("bcrypt");
const { OAuth2Client } = require("google-auth-library");
require("dotenv").config({ quiet: true });
const prisma = require("../config/prisma");
const { userInclude, userToJSON } = require("../models/user");
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const jwt = require("jsonwebtoken");

const user = express.Router();

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 24 * 60 * 60 * 1000,
};

// LOGIN (email + password)
user.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: String(email).trim().toLowerCase() },
      include: userInclude,
    });

    // Users without a stored bcrypt hash (e.g. Google-only accounts) cannot
    // log in with a password.
    if (!existingUser || !existingUser.password) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    // Stored hashes are copied verbatim from MongoDB and compared as-is.
    const isPasswordCorrect = await bcrypt.compare(
      password,
      existingUser.password,
    );

    if (!isPasswordCorrect) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    if (!existingUser.isActive) {
      return res.status(403).json({
        success: false,
        message:
          "Your account is currently inactive. Please contact the administrator.",
      });
    }

    // Same token payload as Google login ({ email }) so userAuth accepts it.
    const token = jwt.sign(
      { email: existingUser.email },
      process.env.JWT_SECRET_KEY,
      { expiresIn: "1d" },
    );

    res.cookie("token", token, cookieOptions);

    return res.status(200).json({
      success: true,
      message: "Successfully logged in",
      user: userToJSON(existingUser),
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
});

// GOOGLE LOGIN

user.post("/google-login", async (req, res) => {
  try {
    // --------------------------------------
    // 1. GET GOOGLE TOKEN
    // --------------------------------------

    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Google token is required.",
      });
    }

    // --------------------------------------
    // 2. VERIFY GOOGLE TOKEN
    // --------------------------------------

    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();

    if (!payload?.email || !payload.email_verified) {
      return res.status(401).json({
        success: false,
        message: "Google email is not verified.",
      });
    }

    // --------------------------------------
    // 3. NORMALIZE EMAIL
    // --------------------------------------

    const email = payload.email.trim().toLowerCase();

    // --------------------------------------
    // 4. CHECK USER IN DATABASE
    // --------------------------------------

    const existingUser = await prisma.user.findUnique({
      where: { email },
      include: userInclude,
    });

    // User not registered by admin
    if (!existingUser) {
      return res.status(403).json({
        success: false,
        message:
          "Your email is not registered. Please contact the administrator.",
      });
    }

    // --------------------------------------
    // 5. CHECK ACCOUNT STATUS
    // --------------------------------------

    if (!existingUser.isActive) {
      return res.status(403).json({
        success: false,
        message:
          "Your account is currently inactive. Please contact the administrator.",
      });
    }

    // --------------------------------------
    // 6. GENERATE JWT
    // --------------------------------------

    const jwtToken = jwt.sign(
      {
        email: existingUser.email,
      },
      process.env.JWT_SECRET_KEY,
      {
        expiresIn: "7d",
      },
    );

    // --------------------------------------
    // 7. GET SAFE USER (password hash is never serialized)
    // --------------------------------------

    const safeUser = userToJSON(existingUser);

    // --------------------------------------
    // 8. SET COOKIE
    // --------------------------------------

    res.cookie("token", jwtToken, {
      httpOnly: true,
      secure: false, // Production HTTPS-la true use pannu
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    });

    // --------------------------------------
    // 9. SUCCESS RESPONSE
    // --------------------------------------

    return res.status(200).json({
      success: true,
      message: "Google login successful.",
      user: safeUser,
    });
  } catch (err) {
    console.error("GOOGLE LOGIN ERROR:", err);

    return res.status(401).json({
      success: false,
      message: "Google authentication failed.",
    });
  }
});

// LOGOUT
user.post("/logout", (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

module.exports = user;
