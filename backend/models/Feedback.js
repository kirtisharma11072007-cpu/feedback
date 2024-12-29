// models/Feedback.js
const mongoose = require('mongoose');

const FeedbackSchema = new mongoose.Schema({
  student_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Student' },
  feedback: [
    {
      subject_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
      teacher_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher' },
      ratings: [
        { question: String, rating: Number }
      ]
    }
  ],
  additional_feedback: {type: String, default: null},
  submitted_at: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Feedback', FeedbackSchema);
