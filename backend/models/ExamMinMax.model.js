import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const examMinMaxSchema = new mongoose.Schema({
  examCategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ExamCategory',
    required: true
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  minTheory: {
    type: Number,
    required: true,
    min: 0
  },
  maxTheory: {
    type: Number,
    required: true,
    min: 0
  },
  minPractical: {
    type: Number,
    required: true,
    min: 0
  },
  maxPractical: {
    type: Number,
    required: true,
    min: 0
  },
  minAssignment: {
    type: Number,
    required: true,
    min: 0
  },
  maxAssignment: {
    type: Number,
    required: true,
    min: 0
  },
  minSubjectPass: {
    type: Number,
    required: true,
    min: 0
  },
  maxSubject: {
    type: Number,
    required: true,
    min: 0
  }
}).add(commonOptionsSchema);

examMinMaxSchema.index(
  { examCategory: 1, subject: 1, is_deleted: 1 },
  { unique: true, partialFilterExpression: { is_deleted: false } }
);

const ExamMinMax = mongoose.model('ExamMinMax', examMinMaxSchema);
export default ExamMinMax;