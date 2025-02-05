import jwt from "jsonwebtoken";

const authenticate = (req, res, next) => {
  try {
    const token = req.header("x-auth-token")?.trim(); // Add trim()

    if (!token) {
      return res.status(401).json({ message: "Access denied. No token provided." });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded.adminId) {
        return res.status(401).json({ message: "Invalid token format" });
      }
      req.admin = decoded;
      next();
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        // Make sure to send a specific message for expired tokens
        return res.status(401).json({ 
          message: "Token expired",
          isExpired: true
        });
      }
      return res.status(401).json({ message: "Invalid token" });
    }
  } catch (error) {
    console.error("Authentication error:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export default authenticate;
