const mongoose = require("mongoose");

const StudentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  roll_no: { type: String, required: true },
  university_roll_no: { type: String, required: true }, // New field
  branch: { type: String, required: true },
  class: { type: String, required: true },
  division: { type: String, required: true }, 
  batch: { type: String, required: true }, 
  subjects: [
    {
      subject_id: { type: mongoose.Schema.Types.ObjectId, ref: "Subject" },
      subject_name: String,
      type: { type: String, enum: ["main", "elective"] },
    },
  ],
});

module.exports = mongoose.model("Student", StudentSchema);
