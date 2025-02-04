import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const marksSchema = new mongoose.Schema({
  examcategory: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ExamCategory',
    required: true
  },
  branch: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true
  },
  year: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Year',
    required: true
  },
  division: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Division',
    required: true
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  subject_code: {
    type: String,
    required: true
  },
  faculty_ids: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Registers',
    required: true
  }],
  theory: {
    marks: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    isAbsent: {
      type: Boolean,
      default: false
    }
  },
  practical: {
    marks: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    isAbsent: {
      type: Boolean,
      default: false
    }
  },
  assignment: {
    marks: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    isAbsent: {
      type: Boolean,
      default: false
    }
  },
  total_marks: {
    type: Number,
    default: 0
  },
  student_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'StudentRegistration',
    required: true
  },
  result: {
    type: String,
    enum: ['Pass', 'Fail', 'Absent'],
    required: true
  },
  status: {
    type: String,
    enum: ['Draft', 'Published'],
    default: 'Draft'
  },
  ...commonOptionsSchema.obj
});

marksSchema.index({ examcategory: 1, student_id: 1, subject: 1 }, { unique: true });
marksSchema.index({ branch: 1, year: 1, division: 1 });
marksSchema.index({ is_deleted: 1, is_disabled: 1 });

const ExamMarks = mongoose.model('ExamMarks', marksSchema);
export default ExamMarks;
