import jwt from "jsonwebtoken";

const authenticate = (req, res, next) => {
  try {
    const authHeader = req.header("Authorization");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access denied. No token provided.",
        shouldLogout: true,
      });
    }

    const token = authHeader.split(" ")[1].trim();

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (!decoded) {
        return res.status(401).json({
          message: "Invalid token",
          shouldLogout: true,
        });
      }

      req.admin = decoded; // Attach decoded user/admin to the request
      next();
      
    } catch (jwtError) {
      if (jwtError.name === "TokenExpiredError") {
        return res.status(401).json({
          message: "Token expired",
          isExpired: true, // Allow frontend to refresh
          shouldLogout: false,
        });
      }
      return res.status(401).json({
        message: "Invalid token",
        shouldLogout: true,
      });
    }
  } catch (error) {
    console.error("Authentication error:", error);
    res.status(500).json({
      message: "Server error",
      shouldLogout: true,
    });
  }
};

// Middleware for admin-only access
export const adminOnly = (req, res, next) => {
  if (!req.admin || req.admin.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

// Middleware for faculty or admin access
export const facultyAndAdmin = (req, res, next) => {
  if (!req.admin || (req.admin.role !== "admin" && req.admin.role !== "faculty")) {
    return res.status(403).json({ message: "Faculty or admin access required" });
  }
  next();
};

export default authenticate;
