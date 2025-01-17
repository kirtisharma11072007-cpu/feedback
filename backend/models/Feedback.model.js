import mongoose from "mongoose";

const FeedbackSchema = new mongoose.Schema({
  student_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Student',
    required: true 
  },
  branch_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Branch',
    required: true 
  },
  year_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Year',
    required: true 
  },
  division_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Division',
    required: true 
  },
  batch_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Batch',
    required: true 
  },
  feedback: [
    {
      subject_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subject",
        required: true,
      },
      teacher_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Teacher",
        required: true,
      },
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
  is_deleted: { type: Boolean, default: false },
  is_disabled: { type: Boolean, default: false },
  last_modified_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  last_modified_date: {
    type: Date
  },
  deletion_date: {
    type: Date
  },
  deletion_reason: String
});

// Add an index for efficient querying by subject and teacher combination
FeedbackSchema.index({ 'feedback.subject_id': 1, 'feedback.teacher_id': 1 });

const Feedback = mongoose.model("Feedback", FeedbackSchema);

export default Feedback;