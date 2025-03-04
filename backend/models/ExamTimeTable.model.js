import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const examTimeTableSchema = new mongoose.Schema({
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
  type: {
    type: String,
    enum: ['Theory', 'Practical'],
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  timeFrom: {
    hours: { type: Number, min: 0, max: 23, required: true },
    minutes: { type: Number, min: 0, max: 59, required: true }
  },
  timeTo: {
    hours: { type: Number, min: 0, max: 23, required: true },
    minutes: { type: Number, min: 0, max: 59, required: true }
  }
}).add(commonOptionsSchema);


const ExamTimeTable = mongoose.model('ExamTimeTable', examTimeTableSchema);
export default ExamTimeTable;