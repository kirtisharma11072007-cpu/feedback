
import express from "express";
import authenticate from "../middleware/adminOnly.js";
const router = express.Router();

router.get("/dashboard", authenticate, (req, res) => {
    res.json({ message: "Welcome to the admin dashboard", adminId: req.admin.adminId });
});


export default router;