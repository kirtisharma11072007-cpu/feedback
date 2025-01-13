import express from "express";

import {
  getFeedbacks,
  getFeedbackStatistics,
  getFeedbackByStudentId,
  getFacultyByFacultyId,
  createFeedback,
  downloadFeedbacks,
  deleteFeedback,
} from "../controller/feedback.controller.js";

const router = express.Router();

router.get("/", getFeedbacks);

router.get("/statistics", getFeedbackStatistics);

router.get("/student/:studentId", getFeedbackByStudentId);

router.get("/faculty", getFacultyByFacultyId);

router.post("/", createFeedback);

router.get("/download", downloadFeedbacks);

router.delete("/:id", deleteFeedback);

export default router;