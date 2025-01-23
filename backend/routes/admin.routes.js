import express from "express";
import authenticate from "../middleware/adminOnly.js";
import { login, changePassword } from "../controller/admin.controller.js";
const router = express.Router();

// Auth routes
router.post("/login", login);

// Protected routes
router.post("/change-password", authenticate, changePassword);

export default router;




