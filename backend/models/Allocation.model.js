import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const allocationSchema = new Schema({
    subject_id: { type: Schema.Types.ObjectId, ref: 'Subject' },
    subject_name: { type: String },
    register_ids: [{ type: Schema.Types.ObjectId, ref: 'Teacher' }],
    batch_id: { type: Schema.Types.ObjectId, ref: 'Batch' },
    branch_id: { type: Schema.Types.ObjectId, ref: 'Branch' },
    division_id: { type: Schema.Types.ObjectId, ref: 'Division' },
    year_id: { type: Schema.Types.ObjectId, ref: 'Year' },
    day: { 
        type: String, 
        enum: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        required: true 
    },
    startTime: {
        hours: { type: Number, min: 0, max: 23, required: true },
        minutes: { type: Number, min: 0, max: 59, required: true }
    },
    endTime: {
        hours: { type: Number, min: 0, max: 23, required: true },
        minutes: { type: Number, min: 0, max: 59, required: true }
    },
    maxClasses: { type: Number, min: 1 },
    hall: { type: String }, // Changed from location to hall
    ...commonOptionsSchema.obj
});

const Allocation = mongoose.model('Allocation', allocationSchema);

export default Allocation;