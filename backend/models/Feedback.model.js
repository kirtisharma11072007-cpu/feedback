import mongoose from "mongoose";
import { commonOptionsSchema } from "./Metadata.model.js";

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
  ...commonOptionsSchema.obj
});

FeedbackSchema.index({ 'feedback.subject_id': 1, 'feedback.teacher_id': 1 });

const Feedback = mongoose.model("Feedback", FeedbackSchema);

export default Feedback;