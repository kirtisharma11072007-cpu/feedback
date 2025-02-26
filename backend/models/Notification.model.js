import mongoose from 'mongoose';

import { commonOptionsSchema } from "./Metadata.model.js";


const notificationSchema = new mongoose.Schema({
  dateFrom: { type: Date, required: true },
  dateTo: { type: Date, required: true },
  visibleTo: { type: [String], required: true },
  displayAt: { type: String, required: true },
  title: { type: String, required: true },
  content: { type: String, required: true },
  priority: { type: Boolean, required: true },
}).add(commonOptionsSchema);

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;