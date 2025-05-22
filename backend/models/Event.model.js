import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const eventSchema = new mongoose.Schema({
  dateRange: {
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true
    }
  },
  activityName: {
    type: String,
    required: true
  },
  details: {
    type: String,
    required: true
  }
}).add(commonOptionsSchema);

const Event = mongoose.model('Event', eventSchema);
export default Event;
