// routes/feedbackRoutes.js
const express = require("express");
const router = express.Router();
const Feedback = require("../models/Feedback");

router.get("/", async (req, res) => {
  const feedback = await Feedback.find()
    .populate("student_id")
    .populate("subject_id")
    .populate("teacher_id");
  res.json(feedback);
});

router.get("/student/:studentId", async (req, res) => {
  const feedback = await Feedback.find({ student_id: req.params.studentId });
  res.json(feedback);
});

router.post("/", async (req, res) => {
  try {
    const { student_id, feedback, additional_feedback } = req.body;

    // Validate required fields
    if (!student_id || !feedback || !Array.isArray(feedback)) {
      return res.status(400).json({ message: "Invalid feedback data" });
    }

    // Create new feedback document
    const newFeedback = new Feedback({
      student_id,
      feedback,
      additional_feedback,
    });

    await newFeedback.save();
    res.status(201).json(newFeedback);
  } catch (error) {
    console.error("Error saving feedback:", error);
    res
      .status(500)
      .json({ message: "Error saving feedback", error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  await Feedback.findByIdAndDelete(req.params.id);
  res.status(204).send();
});

module.exports = router;
