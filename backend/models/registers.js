const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Schema = mongoose.Schema;

// Student Schema
const studentSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  rollNo: {
    type: String,
    required: true,
  },
  universityRollNo: {
    type: String,
    required: true,
  },
  subjects: {
    type: Object,
    required: true,
  },
  batch_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Batch',
  },
  branch_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Branch',
  },
  division_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Division',
  },
  year_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Year',
  },
  __v: {
    type: Number,
    default: 0,
  },
});


// Teacher Schema
const teacherSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  subject_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true,
  },
  department_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true,
  },
  email_address: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
});



const Student = mongoose.model('Student', studentSchema);
const Teacher = mongoose.model('Teacher', teacherSchema);

module.exports = { Student, Teacher };
