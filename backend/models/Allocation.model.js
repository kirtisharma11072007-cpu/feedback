import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const allocationSchema = new Schema({
    subject_id: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    subject_name: { type: String, required: true },
    category: { type: String, enum: ['Theory', 'Practical'], required: true },
    register_ids: { type: Schema.Types.ObjectId, ref: 'Registers', required: true }, // Note: This is already correct for single teacher
    batch_id: { type: Schema.Types.ObjectId, ref: 'Batch', required: false },
    branch_id: { type: Schema.Types.ObjectId, ref: 'Branch', required: true },
    division_id: { type: Schema.Types.ObjectId, ref: 'Division', required: true },
    year_id: { type: Schema.Types.ObjectId, ref: 'Year', required: true },
    day: { 
        type: String, 
        enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        required: false 
    },
    startTime: {
        hours: { type: Number, min: 0, max: 23, required: false },
        minutes: { type: Number, min: 0, max: 59, required: false }
    },
    endTime: {
        hours: { type: Number, min: 0, max: 23, required: false },
        minutes: { type: Number, min: 0, max: 59, required: false }
    },
    maxClasses: { type: Number, min: 1, required: false },
    hall: { type: String, required: false },
    ...commonOptionsSchema.obj
});

allocationSchema.index({
    branch_id: 1,
    subject_id: 1,
    register_ids: 1,
    division_id: 1,
    year_id: 1,
    batch_id: 1,
    category: 1,
    is_deleted: 1
}, { unique: true });

const Allocation = mongoose.model('Allocation', allocationSchema);

export default Allocation;