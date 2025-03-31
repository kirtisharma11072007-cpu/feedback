import express from "express";

import {
  getFeedbacks,
  getFeedbackStatistics,
  getFeedbackByStudentId,
  getFacultyByFacultyId,
  createFeedback,
  deleteFeedback,
  getJustifiedFeedback,
  getSuggestionsFeedback,
  getFacultyTotalFeedback,
} from "../controller/feedback.controller.js";

const router = express.Router();

router.get("/", getFeedbacks);

router.get("/statistics", getFeedbackStatistics);

router.get("/student/:studentId", getFeedbackByStudentId);

router.get("/faculty", getFacultyByFacultyId);

router.get('/justified', getJustifiedFeedback);

router.get('/suggestions', getSuggestionsFeedback);

router.get("/faculty-total-feedback", getFacultyTotalFeedback);

router.post("/", createFeedback);

router.post("/delete", deleteFeedback);
router.delete("/:id", deleteFeedback);

export default router;