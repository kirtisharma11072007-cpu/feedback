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
    required: false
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
    ref: 'Registers',
    required: true
  },
  result: {
    type: String,
    enum: ['Pass', 'Fail', 'Absent','Grace'],
    required: true
  },
  repeater: {
    type: Boolean,
    default: false
  },
  status: {
    type: String,
    enum: ['Draft', 'Published'],
    default: 'Draft'
  },
  ...commonOptionsSchema.obj
});


const ExamMarks = mongoose.model('ExamMarks', marksSchema);
export default ExamMarks;
