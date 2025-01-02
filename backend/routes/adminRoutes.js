
const express = require("express");
const authenticate = require("../middleware/adminOnly");
const router = express.Router();

router.get("/dashboard", authenticate, (req, res) => {
    res.json({ message: "Welcome to the admin dashboard", adminId: req.admin.adminId });
});


module.exports = router;
