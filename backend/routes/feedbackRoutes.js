const express = require("express");
const router = express.Router();
const Feedback = require("../models/Feedback");
const { Student } = require("../models/Registers");
const { mongoose } = require("mongoose");

router.get("/", async (req, res) => {
  const feedbacks = await Feedback.find()
    .populate("subject_id")
    .populate("teacher_id")
    .populate("student_id");
  res.json(feedbacks);
});

router.get("/statistics", async (req, res) => {
  try {
    const { facultyName, branch, subject, division } = req.query;
    console.log("Received query params:", req.query);

    const query = {};
    if (facultyName)
      query["feedback.teacher_id"] = new mongoose.Types.ObjectId(facultyName);
    if (subject)
      query["feedback.subject_id"] = new mongoose.Types.ObjectId(subject);

    const feedbacks = await Feedback.find(query)
      .populate({
        path: "feedback.teacher_id",
        select: "name branch division",
      })
      .populate("feedback.subject_id")
      .populate("student_id");

    const filteredFeedbacks = feedbacks.filter((feedback) => {
      return (
        (!branch || feedback.student_id.branch === branch) &&
        (!division || feedback.student_id.division === division)
      );
    });

    const statistics = {
      facultyName: facultyName
        ? filteredFeedbacks[0]?.feedback[0]?.teacher_id?.name
        : "All Faculty",
      details: `${branch || "All Branches"} - ${division || "All Divisions"}`,
      ratings: Array(5)
        .fill()
        .map((_, i) => ({
          question: `Question ${i + 1}`,
          rating1: 0,
          rating2: 0,
          rating3: 0,
          rating4: 0,
          rating5: 0,
        })),
    };

    filteredFeedbacks.forEach((feedback) => {
      feedback.feedback.forEach((fb) => {
        fb.ratings.forEach((rating, index) => {
          if (index < 5) {
            statistics.ratings[index][`rating${rating.rating}`]++;
          }
        });
      });
    });

    res.json(statistics);
  } catch (error) {
    console.error("Error getting feedback statistics:", error);
    res.status(500).json({
      message: "Error getting feedback statistics",
      error: error.message,
    });
  }
});

router.get("/student/:studentId", async (req, res) => {
  const feedback = await Feedback.find({ student_id: req.params.studentId });
  res.json(feedback);
});

router.get("/faculty", async (req, res) => {
  try {
    const faculty = await Register.find({ role: "teacher" }).select(
      "name branch division"
    );
    res.json(faculty);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error fetching faculty", error: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { student_id, feedback, additional_feedback } = req.body;

    if (!student_id) {
      return res.status(400).json({ message: "Missing student_id" });
    }
    if (!feedback || !Array.isArray(feedback)) {
      return res.status(400).json({ message: "Invalid feedback data, expected an array" });
    }

    // Find the student by roll number
    const student = await Student.findOne({ rollNo: student_id });
    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    for (const fb of feedback) {
      if (!fb.subject_id || !fb.teacher_id || !Array.isArray(fb.ratings)) {
        return res.status(400).json({ 
          message: "Each feedback entry must have subject_id, teacher_id, and ratings array" 
        });
      }
      
      for (const rating of fb.ratings) {
        if (!rating.question || !rating.rating || rating.rating < 1 || rating.rating > 5) {
          return res.status(400).json({ 
            message: "Each rating must have a question and a rating value between 1 and 5" 
          });
        }
      }
    }

    const newFeedback = new Feedback({
      student_id: student._id, 
      branch: student.branch_id,
      feedback,
      additional_feedback,
    });

    await newFeedback.save();

    res.status(201).json({
      message: "Feedback saved successfully",
      feedback: newFeedback,
    });
  } catch (error) {
    console.error("Error saving feedback:", error);
    res.status(500).json({
      message: "Error saving feedback",
      error: error.message,
    });
  }
});

router.delete("/:id", async (req, res) => {
  await Feedback.findByIdAndDelete(req.params.id);
  res.status(204).send();
});

module.exports = router;