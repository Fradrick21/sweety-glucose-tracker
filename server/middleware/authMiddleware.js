import jwt from "jsonwebtoken";
import pool from "../config/db.js";

const protect = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  // Check authorization header
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Access denied. No token provided",
    });
  }

  // Extract token
  const token = authHeader.split(" ")[1];

  let decoded;

  // Verify JWT token
  try {
    decoded = jwt.verify(
      token,
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }

  // Validate decoded user ID
  if (
    !decoded ||
    !Number.isInteger(decoded.userId) ||
    decoded.userId <= 0
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid token",
    });
  }

  try {
    // Find authenticated user
    const result = await pool.query(
      "SELECT id, name, email FROM users WHERE id = $1",
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    // Attach user to request
    req.user = result.rows[0];

    // Continue to controller
    next();

  } catch (error) {
    console.error("Authentication error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export default protect;