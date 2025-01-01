const express = require("express");
const bcrypt = require("bcrypt");
const Register = require("../models/registers");
const adminOnly = require("../middleware/adminOnly");

const router = express.Router();

router.post("/login", async (req, res) => {
    const { email_address, password } = req.body;

    try {
        const user = await Register.findOne({ email_address });
        if (!user) {
            return res.status(400).json({ error: "Invalid email or password." });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            return res.status(400).json({ error: "Invalid email or password." });
        }

        if (user.designation_id.toString() !== "6774debb7bac06f6a97757fe") {
            return res.status(403).json({ error: "Access denied. Admins only." });
        }

        const token = "fake-jwt-token-for-testing"; // Replace with JWT implementation
        res.status(200).json({ token, message: "Login successful." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Internal server error." });
    }
});

module.exports = router;
