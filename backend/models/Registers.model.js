import mongoose from "mongoose";
import bcrypt from 'bcrypt';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;


const registerSchema = new Schema({
  name: { type: String },
  email: { type: String },
  password: { type: String },
  designation_id: { type: Schema.Types.ObjectId, ref: 'Designation', required: true },

  // Teacher specific fields
  dateOfBirth: { type: Date, sparse: true },
  mobileNumber: { type: String, sparse: true },
  department: { type: String, sparse: true },
  comment: { type: String, sparse: true },
  subject_ids: [{
    type: Schema.Types.ObjectId,
    ref: 'Subject',
    sparse: true
  }],

  firstName: { type: String, sparse: true },
  surName: { type: String, sparse: true },
  fatherName: { type: String, sparse: true },
  motherName: { type: String, sparse: true },
  fullName: { type: String, sparse: true },
  dob: { type: Date, sparse: true },
  gender: { type: String, sparse: true },
  age: { type: Number, sparse: true },
  placeOfBirth: { type: String, sparse: true },
  motherTongue: { type: String, sparse: true },
  bloodGroup: { type: String, sparse: true },
  nationality: { type: String, sparse: true },
  religion: { type: String, sparse: true },
  caste: { type: String, sparse: true },
  category: { type: String, sparse: true },
  aadharNumber: { type: String, sparse: true },
  panNumber: { type: String, sparse: true },
  alternateNumbers: {
    type: [String],
    default: undefined,
    sparse: true,
    select: function () {
      return this.designation_id?.name === 'Student';
    }
  },
  fatherNumbers: {
    type: [String],
    default: undefined,
    sparse: true,
    select: function () {
      return this.designation_id?.name === 'Student';
    }
  },
  motherNumbers: {
    type: [String],
    default: undefined,
    sparse: true,
    select: function () {
      return this.designation_id?.name === 'Student';
    }
  },
  smsNumbers: {
    type: [String],
    default: undefined,
    sparse: true,
    select: function () {
      return this.designation_id?.name === 'Student';
    }
  },
  fatherOccupation: { type: String, sparse: true },
  motherOccupation: { type: String, sparse: true },
  familyAnnualIncome: { type: Number, sparse: true },
  permanentAddress: { type: String, sparse: true },
  temporaryAddress: { type: String, sparse: true },
  mentor_id: { type: Schema.Types.ObjectId, ref: 'Registers', sparse: true },
  universityRollNumber: { type: String, sparse: true },
  universityAdditionalNumber: { type: String, sparse: true },
  rollNumber: { type: String, sparse: true },
  batch_id: { type: Schema.Types.ObjectId, ref: 'Batch', sparse: true },
  branch_id: { type: Schema.Types.ObjectId, ref: 'Branch', sparse: true },
  division_id: { type: Schema.Types.ObjectId, ref: 'Division', sparse: true },
  year_id: { type: Schema.Types.ObjectId, ref: 'Year', sparse: true },
  documentsComplete: { type: String, enum: ['completed', 'pending'], sparse: true },
  remarks: { type: String, sparse: true },

  ...commonOptionsSchema.obj
});

registerSchema.index({ email: 1 });
registerSchema.index({ rollNumber: 1 });
registerSchema.index({ universityRollNumber: 1 });
registerSchema.index({ designation_id: 1 });

registerSchema.pre('save', async function(next) {
  try {
    if (this.isModified('password') && this.password) {
      this.password = await bcrypt.hash(this.password, 10);
    }

    const designation = await mongoose.model('Designation').findById(this.designation_id);
    if (designation && designation.name.toLowerCase() === 'student') {
      const hasRollNumber = this.rollNumber && this.rollNumber.toString().trim();
      const hasUniversityRollNumber = this.universityRollNumber && this.universityRollNumber.toString().trim();
      
      if (!hasRollNumber || !hasUniversityRollNumber) {
        const missingFields = [];
        if (!hasRollNumber) missingFields.push('Roll Number');
        if (!hasUniversityRollNumber) missingFields.push('University Roll Number');
        throw new Error(`Missing required fields for student: ${missingFields.join(', ')}`);
      }
    }
    next();
  } catch (error) {
    next(error);
  }
});

const Registers = mongoose.model('Registers', registerSchema);
export default Registers;
