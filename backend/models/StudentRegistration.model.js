import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const studentRegistrationSchema = new Schema({
    firstName: { type: String, required: true },
    surName: { type: String, required: true },
    fatherName: { type: String, required: true },
    motherName: String,
    fullName: { type: String, required: true },
    dob: { type: Date, required: true },
    gender: {
        type: String,
        required: true
    },
    age: Number,
    placeOfBirth: String,
    motherTongue: String,
    bloodGroup: String,
    nationality: {
        type: String,
    },
    religion: String,
    caste: String,
    category: String,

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

    fatherOccupation: String,
    motherOccupation: String,
    familyAnnualIncome: Number,

    permanentAddress:  String ,
    temporaryAddress:  String ,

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
    documentsComplete: {
        type: String,
        enum: ['completed', 'pending'], // Only allow these two values
        required: true
    },
    remarks: String,
});

studentRegistrationSchema.add(commonOptionsSchema);

const StudentRegistration = mongoose.model('StudentRegistration', studentRegistrationSchema);
export default StudentRegistration;
