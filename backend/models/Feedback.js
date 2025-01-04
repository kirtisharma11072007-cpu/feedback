const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema({
  student_id: { type: String, required: true },
  feedback: [{
    subject_id: { type: String, required: true },
    teacher_id: { type: String, required: false },
    ratings: [{
      question: { type: String, required: true },
      rating: { type: Number, required: true, min: 1, max: 5 }
    }]
  }],
  additional_feedback: { type: String },
  submitted_at: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Feedback', FeedbackSchema);
