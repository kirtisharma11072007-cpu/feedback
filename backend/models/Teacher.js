// models/Teacher.js
const mongoose = require("mongoose");

const TeacherSchema = new mongoose.Schema({
  name: { type: String, required: true },
  subject_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Subject",
    required: true,
  },
  subject_name: { type: String, required: true },
  branch: { type: String, required: true },
  year: { type: String, required: true },
  section: {
    type: String,
    required: true,
  },
});

module.exports = mongoose.model("Teacher", TeacherSchema);
