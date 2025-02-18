import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const conductedClassSchema = new Schema({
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
    category: { type: String, enum: ['Theory', 'Practical'], required: true },
    maxStudents: { type: Number, min: 0, required: true },
    presentCount: { type: Number, min: 0, required: true },
    presentPercentage: { type: Number, min: 0, max: 100, required: true },
    startTime: {
        hours: { type: Number, min: 0, max: 23, required: true },
        minutes: { type: Number, min: 0, max: 59, required: true }
    },
    endTime: {
        hours: { type: Number, min: 0, max: 23, required: true },
        minutes: { type: Number, min: 0, max: 59, required: true }
    },
    proctorNotes: {
        title: { type: String },
        content: { type: String },
        assignment: { type: String }
    }
});

conductedClassSchema.add(commonOptionsSchema);

conductedClassSchema.index({ 
    date: 1,
    branch_id: 1, 
    year_id: 1, 
    division_id: 1,
    is_deleted: 1
});

conductedClassSchema.index({ 
    branch_id: 1, 
    year_id: 1, 
    division_id: 1,
    subject_id: 1,
    faculty_id: 1,
    batch_id: 1,
    allocation_id: 1,
    is_deleted: 1
});

const ConductedClass = mongoose.model('ConductedClass', conductedClassSchema);
export default ConductedClass;