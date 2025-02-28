import mongoose from "mongoose";
import { commonOptionsSchema } from "./Metadata.model.js";

const LeaveSchema = new mongoose.Schema({
  register_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Registers',
    required: true,
  },
  designation_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Designation',
    required: true,
  },
  leaveType: {
    type: String,
    required: true,
  },
  fromDate: {
    type: Date,
    required: true,
  },
  toDate: {
    type: Date,
    required: true,
  },
  noOfDays: {
    type: Number,
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'Pending',
  },
  comments: {
    type: String,
  },
  ...commonOptionsSchema.obj,
});

const Leave = mongoose.model('Leave', LeaveSchema);

export default Leave;