import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

// Simplified schema with only essential database-level validations
const studentRegistrationSchema = new Schema({
    firstName: { type: String, required: true },
    surName: { type: String, required: true },
    fatherName: { type: String, required: true },
    motherName: String,
    fullName: { type: String, required: true },
    dob: { type: Date, required: true },
    gender: { type: String, required: true },
    age: Number,
    placeOfBirth: String,
    motherTongue: String,
    bloodGroup: String,
    nationality: String,
    religion: String,
    caste: String,
    category: String,
    aadharNumber: String,
    panNumber: String,
    mobileNumber: { type: String, required: true },
    alternateNumbers: [String],
    fatherNumbers: [String],
    motherNumbers: [String],
    email: { type: String, required: true, unique: true },
    fatherOccupation: String,
    motherOccupation: String,
    familyAnnualIncome: Number,
    permanentAddress: String,
    temporaryAddress: String,
    mentor_id: { type: Schema.Types.ObjectId, ref: 'Teacher', required: false },
    universityRollNumber: { type: String, required: true, unique: true },
    universityAdditionalNumber: String,
    rollNumber: { type: String, required: true, unique: true },
    branch_id: { type: Schema.Types.ObjectId, ref: 'Branch', required: true },
    year_id: { type: Schema.Types.ObjectId, ref: 'Year', required: true },
    batch_id: { type: Schema.Types.ObjectId, ref: 'Batch', required: true },
    division_id: { type: Schema.Types.ObjectId, ref: 'Division', required: true },
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    subjects: {
        main: [{
            subject_id: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
            subject_name: String
        }],
        elective: [{
            subject_id: { type: Schema.Types.ObjectId, ref: 'Subject' },
            subject_name: String
        }]
    },
    designation_id: { type: Schema.Types.ObjectId, ref: 'Designation', required: true },
    documentsComplete: { type: String, enum: ['completed', 'pending'], required: true },
    remarks: String,
});

studentRegistrationSchema.add(commonOptionsSchema);

const StudentRegistration = mongoose.model('StudentRegistration', studentRegistrationSchema);
export default StudentRegistration;
