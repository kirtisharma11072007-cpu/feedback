const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const studentSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  rollNo: {
    type: String,
    required: true,
    unique: true,
  },
  universityRollNo: {
    type: String,
    required: true,
    unique: true,
  },
  subjects: {
    main: [
      {
        subject_id: { type: mongoose.Schema.Types.ObjectId, ref: "Subject" },
        subject_name: String,
      },
    ],
    elective: [
      {
        subject_id: { type: mongoose.Schema.Types.ObjectId, ref: "Subject" },
        subject_name: String,
      },
    ],
  },
  batch_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Batch",
  },
  branch_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Branch",
  },
  division_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Division",
  },
  year_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Year",
  },
  __v: {
    type: Number,
    default: 0,
  },
});

const teacherSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  designation_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Designation",
  },
  subject_ids: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Subject",
    },
  ],
});

const Student = mongoose.model("Student", studentSchema);
const Teacher = mongoose.model("Teacher", teacherSchema);

module.exports = { Student, Teacher };
