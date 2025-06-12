import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const absentSchema = new Schema({
    date: { type: Date, required: true },
    day: { 
        type: String, 
        enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
        required: true 
    },
    branch_id: { type: Schema.Types.ObjectId, ref: 'Branch', required: true },
    year_id: { type: Schema.Types.ObjectId, ref: 'Year', required: true },
    division_id: { type: Schema.Types.ObjectId, ref: 'Division', required: true },
    subject_id: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    faculty_id: { type: Schema.Types.ObjectId, ref: 'Registers', required: true },
    batch_id: { type: Schema.Types.ObjectId, ref: 'Batch', required: false },
    allocation_id: { type: Schema.Types.ObjectId, ref: 'Allocation', required: true },
    conducted_class_id: { type: Schema.Types.ObjectId, ref: 'ConductedClass', required: true },
    student_id: { type: Schema.Types.ObjectId, ref: 'Registers', required: true },
    comment: { type: String, required: false },
    category: { type: String, enum: ['Theory', 'Practical'], required: true },
    startTime: {
        hours: { type: Number, min: 0, max: 23, required: true },
        minutes: { type: Number, min: 0, max: 59, required: true }
    },
    endTime: {
        hours: { type: Number, min: 0, max: 23, required: true },
        minutes: { type: Number, min: 0, max: 59, required: true }
    },
    notificationStatus: {
        sent: { type: Boolean, default: false },
        sentAt: Date,
        error: String,
        transaction_id: String,
        recipients: [{
            number: String,
            status: { type: String, enum: ['SUCCESS', 'FAILED'] },
            sentAt: Date,
            transaction_id: String
        }]
    }
});

absentSchema.add(commonOptionsSchema);

absentSchema.index({ 
    date: 1,
    conducted_class_id: 1,
    student_id: 1,
    branch_id: 1,
    year_id: 1,
    division_id: 1,
    subject_id: 1
});

const Absent = mongoose.model('Absent', absentSchema);
export default Absent;