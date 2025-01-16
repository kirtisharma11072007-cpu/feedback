import jwt from "jsonwebtoken";


const authenticate = (req, res, next) => {
  try {
    const token = req.header("x-auth-token");
    console.log("Authenticating request...");
    console.log("Token received:", token ? "Yes" : "No");

    if (!token) {
      console.log("No token provided");
      return res.status(401).json({ message: "Access denied. No token provided." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log("Token decoded successfully:", decoded);

    if (!decoded.adminId) {
      console.log("No adminId in token");
      return res.status(400).json({ message: "Invalid token format" });
    }

    req.admin = decoded;
    console.log("Authentication successful for adminId:", decoded.adminId);
    next();
  } catch (error) {
    console.error("Authentication error:", error);
    res.status(400).json({ message: "Invalid token.", error: error.message });
  }
};

export default authenticate;