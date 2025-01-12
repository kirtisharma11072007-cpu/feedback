const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const studentSchema = new Schema({
  name: { type: String, required: true },
  rollNo: { type: String, required: true, unique: true },
  universityRollNo: { type: String, required: true, unique: true },
  subjects: {
    main: [{
      subject_id: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
      subject_name: { type: String, required: true }
    }],
    elective: [{
      subject_id: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
      subject_name: { type: String, required: true }
    }]
  },
  batch_id: { type: Schema.Types.ObjectId, ref: 'Batch', required: true },
  branch_id: { type: Schema.Types.ObjectId, ref: 'Branch', required: true },
  division_id: { type: Schema.Types.ObjectId, ref: 'Division', required: true },
  year_id: { type: Schema.Types.ObjectId, ref: 'Year', required: true }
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
