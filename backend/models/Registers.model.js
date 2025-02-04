import mongoose from "mongoose";
import bcrypt from 'bcrypt';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const registerSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String }, // Removed required and unique
  password: { type: String }, // Removed required
  designation_id: { type: Schema.Types.ObjectId, ref: 'Designation', required: true },
  
  // Student specific fields
  rollNumber: { type: String, sparse: true },
  universityRollNumber: { type: String, sparse: true },
  subjects: {
    main: [{
      subject_id: { type: Schema.Types.ObjectId, ref: 'Subject' },
      subject_name: { type: String }
    }],
    elective: [{
      subject_id: { type: Schema.Types.ObjectId, ref: 'Subject' },
      subject_name: { type: String }
    }]
  },
  batch_id: { type: Schema.Types.ObjectId, ref: 'Batch' },
  branch_id: { type: Schema.Types.ObjectId, ref: 'Branch' },
  division_id: { type: Schema.Types.ObjectId, ref: 'Division' },
  year_id: { type: Schema.Types.ObjectId, ref: 'Year' },

  // Teacher specific fields
  dateOfBirth: { type: Date },
  mobileNumber: { type: String },
  comment: { type: String },
  department: { type: String },
  subject_ids: [{ type: Schema.Types.ObjectId, ref: "Subject" }],

  ...commonOptionsSchema.obj
});

// Add indexes for efficient queries
registerSchema.index({ email: 1 });
registerSchema.index({ rollNumber: 1 });
registerSchema.index({ universityRollNumber: 1 });
registerSchema.index({ designation_id: 1 });

// Hash password before saving
registerSchema.pre('save', async function(next) {
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 10);
  }
  next();
});

// Instance method to check if user is student
registerSchema.methods.isStudent = function() {
  return this.rollNumber && this.universityRollNumber;
};

// Instance method to check if user is teacher
registerSchema.methods.isTeacher = function() {
  return this.department && this.subject_ids;
};

// Instance method to check if user is admin
registerSchema.methods.isAdmin = function() {
  // You would need to set up specific designation IDs for admins
  return !this.isStudent() && !this.isTeacher();
};

// Add these static methods to the schema
registerSchema.statics.getStudents = async function() {
  return this.find({
    designation_id: { $in: await Designation.find({ name: 'Student' }).select('_id') }
  });
};

registerSchema.statics.getTeachers = async function() {
  return this.find({
    designation_id: { $in: await Designation.find({ name: 'Faculty' }).select('_id') }
  });
};

registerSchema.statics.getAdmins = async function() {
  return this.find({
    designation_id: { $in: await Designation.find({ name: 'Admin' }).select('_id') }
  });
};


const registersSchema = new Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String },
    designation_id: { type: Schema.Types.ObjectId, ref: 'Designation', required: true },
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['admin', 'faculty'], required: true },
});

registersSchema.add(commonOptionsSchema);

const Registers = mongoose.model('Registers', registersSchema);
export default Registers;
