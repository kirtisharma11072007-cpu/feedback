const mongoose = require("mongoose");

const StudentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  rollNo: { type: String, required: true },
  universityRollNo: { type: String, required: true },
  branch: { type: String, required: true },
  classYear: { type: String, required: true },
  section: { type: String, required: true },
  
  subjects: {
    main: [
      {
        subject_id: { type: mongoose.Schema.Types.ObjectId, ref: "Subject" },
        subject_name: String, // Name of the main subject
      },
    ],
    elective: [
      {
        subject_id: { type: mongoose.Schema.Types.ObjectId, ref: "Subject" },
        subject_name: String, // Name of the elective subject
      },
    ],
  },
});

module.exports = mongoose.model("Student", StudentSchema);
