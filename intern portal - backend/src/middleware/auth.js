const jwt = require("jsonwebtoken");
const User = require("../models/user");

const userAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Please login",
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);

    if (!decoded.email) {
      return res.status(401).json({
        success: false,
        message: "Invalid authentication token",
      });
    }

    const user = await User.findOne({
      email: decoded.email,
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    // Attach actual MongoDB user document
    req.user = user;

    console.log("========== AUTH DEBUG ==========");
    console.log("JWT EMAIL:", decoded.email);
    console.log("AUTH EMAIL:", user.email);
    console.log("AUTH USER ID:", user._id.toString());
    console.log("================================");

    next();
  } catch (error) {
    console.error("AUTH ERROR:", error.message);

    return res.status(401).json({
      success: false,
      message: "Authentication failed",
    });
  }
};

module.exports = userAuth;
