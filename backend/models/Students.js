// models/Student.js
const mongoose = require('mongoose');

const StudentSchema = new mongoose.Schema({
  name: String,
  roll_no: String,
  branch: String,
  class: String,
  subjects: [
    {
      subject_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject' },
      subject_name: String,
      type: { type: String, enum: ['main', 'elective'] },
    },
  ],
});

module.exports = mongoose.model('Student', StudentSchema);
