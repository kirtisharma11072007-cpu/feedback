import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const subjectEnrollmentSchema = new Schema({
    student_id: {
        type: Schema.Types.ObjectId,
        ref: 'Registers',  // Fix reference to match the actual model name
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
        enum: ['theory', 'practical'],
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
        required: false
    }
});

subjectEnrollmentSchema.add(commonOptionsSchema);

subjectEnrollmentSchema.index(
    { 
        student_id: 1, 
        subject_id: 1,
        branch_id: 1,
        year_id: 1,
        division_id: 1,
        batch_id: 1,
        is_deleted: 1 
    },
    { unique: true, partialFilterExpression: { is_deleted: false } }
);

subjectEnrollmentSchema.pre('save', async function(next) {
    try {
        const existing = await this.constructor.findOne({
            student_id: this.student_id,
            subject_id: this.subject_id,
            is_deleted: false
        });

        if (existing) {
            if (!this._id || !existing._id.equals(this._id)) {
                throw new Error('Student is already enrolled in this subject');
            }
        }
        next();
    } catch (error) {
        next(error);
    }
});

const SubjectEnrollment = mongoose.model('SubjectEnrollment', subjectEnrollmentSchema);
export default SubjectEnrollment;
