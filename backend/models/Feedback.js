const mongoose = require("mongoose");

const FeedbackSchema = new mongoose.Schema({
  student_id: { type: String, required: true },
  feedback: [
    {
      student_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
        required: true,
      },
      subject_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subject",
        required: true,
      }, // Subject reference
      teacher_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Register",
        required: true,
      }, // Teacher reference
      ratings: [
        {
          question: { type: String, required: true },
          rating: { type: Number, required: true, min: 1, max: 5 },
        },
      ],
    },
  ],
  additional_feedback: { type: String },
  submitted_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Feedback", FeedbackSchema);
