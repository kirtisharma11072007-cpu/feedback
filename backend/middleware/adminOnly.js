import jwt from "jsonwebtoken";

// const authenticate = (req, res, next) => {
//   try {
//     const token = req.header("x-auth-token")?.trim();

//     if (!token) {
//       return res.status(401).json({
//         message: "Access denied. No token provided.",
//         shouldLogout: true
//       });
//     }

//     try {
//       const decoded = jwt.verify(token, process.env.JWT_SECRET);

//       if (!decoded.adminId) {
//         return res.status(401).json({
//           message: "Invalid token format",
//           shouldLogout: true
//         });
//       }

//       req.admin = decoded;
//       next();

//     } catch (jwtError) {
//       if (jwtError.name === 'TokenExpiredError') {
//         return res.status(401).json({
//           message: "Token expired",
//           isExpired: true,
//           shouldLogout: true
//         });
//       }
//       return res.status(401).json({
//         message: "Invalid token",
//         shouldLogout: true
//       });
//     }
//   } catch (error) {
//     console.error("Authentication error:", error);
//     res.status(500).json({
//       message: "Server error",
//       shouldLogout: true
//     });
//   }
// };

const authenticate = (req, res, next) => {
  try {
    // Extract token from the "Authorization" header
    const authHeader = req.header("Authorization");

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access denied. No token provided.",
        shouldLogout: true
      });
    }

    // Extract token part (remove "Bearer ")
    const token = authHeader.split(" ")[1].trim();

    try {
      // Verify the token
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      if (!decoded.adminId) {
        return res.status(401).json({
          message: "Invalid token format",
          shouldLogout: true
        });
      }

      req.admin = decoded; // Attach decoded payload to request
      next(); // Continue to the next middleware

    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          message: "Token expired",
          isExpired: true,
          shouldLogout: true
        });
      }
      return res.status(401).json({
        message: "Invalid token",
        shouldLogout: true
      });
    }
  } catch (error) {
    console.error("Authentication error:", error);
    res.status(500).json({
      message: "Server error",
      shouldLogout: true
    });
  }
};


// Create role-specific middleware
export const adminOnly = (req, res, next) => {
  console.log("Role checking:")
  if (req.admin.role !== 'admin') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

export const facultyAndAdmin = (req, res, next) => {
  if (req.admin.role !== 'admin' && req.admin.role !== 'faculty') {
    return res.status(403).json({ message: 'Faculty or admin access required' });
  }
  next();
};

export default authenticate;
