import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const subjectSchema = new mongoose.Schema({
  compulsion: {
    type: Boolean
  },
  name: {
    type: String,
    required: true
  },
  branch: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
    required: true
  }],
  part: {
    type: String,
  },
  subjects_abbr: {
    type: String,
    required: true
  },
  subject_code: {
    type: String,
    required: true
  },
  category: {
    type: String,
    enum: ['theory', 'practical'],
    default: 'theory'
  },
  type: {
    type: String,
    enum: ['main', 'elective'],
    default: 'main'
  }
}).add(commonOptionsSchema);  // Add the common options including metadata

const Subject = mongoose.model('Subject', subjectSchema);

export default Subject;