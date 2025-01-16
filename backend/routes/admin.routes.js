import express from "express";
import authenticate from "../middleware/adminOnly.js";
import { changePassword } from "../controller/admin.controller.js";
const router = express.Router();

router.post("/change-password", authenticate, changePassword);

router.get("/dashboard", authenticate, (req, res) => {
    res.json({ message: "Welcome to the admin dashboard", adminId: req.admin.adminId });
});


export default router;




