import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const studentRegistrationSchema = new Schema({
    // Personal Details
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    fatherName: { type: String, required: true },
    motherName: String,
    fullName: { type: String, required: true },
    dob: { type: Date, required: true },
    gender: {
        type: String,
        enum: ['male', 'female', 'transgender', 'prefer_not_to_say'],
        required: true
    },
    age: Number,
    placeOfBirth: String,
    motherTongue: String,
    bloodGroup: String,
    nationality: {
        type: String,
        default: 'indian'
    },
    religion: String,
    caste: String,
    category: String,

    // Identity Details
    aadharNumber: {
        type: String,
        validate: {
            validator: function (v) {
                return /^\d{12}$/.test(v);
            }
        }
    },
    panNumber: {
        type: String,
        validate: {
            validator: function (v) {
                return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(v);
            }
        }
    },

    // Contact Details
    mobileNumber: {
        type: String,
        required: true,
        validate: {
            validator: function (v) {
                return /^91[0-9]{10}$/.test(v);
            }
        }
    },
    alternateNumbers: [String],
    fatherNumbers: [String],
    motherNumbers: [String],
    email: {
        type: String,
        required: true,
        unique: true,
        validate: {
            validator: function (v) {
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
            }
        }
    },

    // Family Details
    fatherOccupation: String,
    motherOccupation: String,
    familyAnnualIncome: Number,

    // Address
    permanentAddress: {
        line1: String,
        line2: String,
        line3: String,
        line4: String
    },
    temporaryAddress: {
        line1: String,
        line2: String,
        line3: String,
        line4: String
    },

    // Academic Details
    mentor_id: { type: Schema.Types.ObjectId, ref: 'Teacher', required: true },
    universityRollNumber: { type: String, required: true, unique: true },
    universityAdditionalNumber: String,
    rollNumber: { type: String, required: true, unique: true },
    branch_id: { type: Schema.Types.ObjectId, ref: 'Branch', required: true },
    year_id: { type: Schema.Types.ObjectId, ref: 'Year', required: true },
    batch_id: { type: Schema.Types.ObjectId, ref: 'Batch', required: true },
    division_id: { type: Schema.Types.ObjectId, ref: 'Division', required: true },

    // Login Details
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },

    // Subjects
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

    // Status and Metadata
    designation_id: { type: Schema.Types.ObjectId, ref: 'Designation', required: true },
    documentsComplete: {
        type: String,
        enum: ['completed', 'pending'],
        default: 'pending'
    },
    remarks: String,
    status: {
        type: String,
        enum: ['active', 'inactive', 'pending'],
        default: 'pending'
    }
});

// Add commonOptionsSchema
studentRegistrationSchema.add(commonOptionsSchema);

// Add indexes for frequently queried fields
studentRegistrationSchema.index({ username: 1 }, { unique: true });
studentRegistrationSchema.index({ universityRollNumber: 1 }, { unique: true });
studentRegistrationSchema.index({ rollNumber: 1 }, { unique: true });
studentRegistrationSchema.index({ email: 1 }, { unique: true });

const StudentRegistration = mongoose.model('StudentRegistration', studentRegistrationSchema);
export default StudentRegistration;
