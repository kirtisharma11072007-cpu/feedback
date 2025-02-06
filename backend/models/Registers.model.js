import mongoose from "mongoose";
// Change bcrypt to bcryptjs
import bcrypt from 'bcryptjs'; // Change this line
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;


const registerSchema = new Schema({
  name: { type: String },
  email: { type: String, required: true, unique: true }, // Make email required and unique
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
    // Only hash password if it's modified AND not already hashed
    if (this.isModified('password') && this.password && !this.password.startsWith('$2a$')) {
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(this.password, salt);
      console.log('Password hashing in pre-save:', {
        password: this.password,
        prefix: this.password.substring(0, 4)
      });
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

// Fix the comparePassword method
registerSchema.methods.comparePassword = async function(candidatePassword) {
  try {
    // Add debug logs
    console.log('Comparing passwords:');
    console.log('Candidate (plain):', candidatePassword);
    console.log('Stored (hashed):', this.password);
    
    // Use bcrypt.compare directly
    const isMatch = await bcrypt.compare(candidatePassword, this.password);
    console.log('bcrypt.compare result:', isMatch);
    return isMatch;
  } catch (error) {
    console.error('Error comparing passwords:', error);
    return false;
  }
};

const Registers = mongoose.model('Registers', registerSchema);
export default Registers;
