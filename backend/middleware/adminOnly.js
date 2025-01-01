const Register = require("../models/registers"); 

const adminOnly = async (req, res, next) => {
  const userId = req.userId;
  const user = await Register.findById(userId);

  if (!user || user.designation_id.toString() !== "6774debb7bac06f6a97757fe") {
    return res.status(403).json({ error: "Access denied. Admins only." });
  }

  next();
};

module.exports = adminOnly;
