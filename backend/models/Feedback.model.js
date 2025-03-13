import mongoose from "mongoose";
import { commonOptionsSchema } from "./Metadata.model.js";

const ratingSchema = new mongoose.Schema({
  question_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Question",
    required: true
  },
  question_text: {
    type: String,
    required: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5
  }
}, { _id: false }); // Disable _id generation for subdocuments

const subjectFeedbackSchema = new mongoose.Schema({
  subject_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subject",
    required: true,
  },
  teacher_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Registers",
    required: true,
  },
  ratings: [ratingSchema]
}, { _id: false }); // Disable _id generation for subdocuments

const FeedbackSchema = new mongoose.Schema({
  student_id: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Registers',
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
    required: false
  },
  feedback: [subjectFeedbackSchema],
  additional_feedback: { type: String },
  ...commonOptionsSchema.obj
});

const Feedback = mongoose.model("Feedback", FeedbackSchema);
export default Feedback;