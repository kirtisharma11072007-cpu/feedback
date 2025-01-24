import express from "express";
import authenticate from "../middleware/adminOnly.js";
import {
  createBranch,
  getBranches,
  getBranchById,
  updateBranch,
  deleteBranch,
} from "../controller/branch.controller.js";

const router = express.Router();

router.get("/", getBranches); // Remove authenticate for GET
router.post("/", authenticate, createBranch);
router.get("/:id", authenticate, getBranchById);
router.put("/:id", authenticate, updateBranch);
router.delete("/:id", authenticate, deleteBranch);

export default router;
