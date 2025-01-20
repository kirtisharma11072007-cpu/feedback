import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const subjectEnrollmentSchema = new Schema({
    student_id: {
        type: Schema.Types.ObjectId,
        ref: 'StudentRegistration',
        required: true
    },
    subject_id: {
        type: Schema.Types.ObjectId,
        ref: 'Subject',
        required: true
    },
    subject_name: {
        type: String,
        required: true
    },
    subject_type: {
        type: String,
        enum: ['main', 'elective'],
        required: true
    },
    compulsion: {
        type: String,
        enum: ['required', 'optional'],
        required: true
    },
    category: {
        type: String,
        required: true
    },
    branch_id: {
        type: Schema.Types.ObjectId,
        ref: 'Branch',
        required: true
    },
    year_id: {
        type: Schema.Types.ObjectId,
        ref: 'Year',
        required: true
    },
    division_id: {
        type: Schema.Types.ObjectId,
        ref: 'Division',
        required: true
    },
    batch_id: {
        type: Schema.Types.ObjectId,
        ref: 'Batch',
        required: true
    }
});

// Add commonOptionsSchema for metadata tracking
subjectEnrollmentSchema.add(commonOptionsSchema);

// Add compound index to prevent duplicate enrollments
subjectEnrollmentSchema.index(
    { student_id: 1, subject_id: 1 },
    { unique: true }
);

const SubjectEnrollment = mongoose.model('SubjectEnrollment', subjectEnrollmentSchema);
export default SubjectEnrollment;
