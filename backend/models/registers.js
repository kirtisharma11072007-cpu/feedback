const mongoose = require("mongoose");

const RegisterSchema = new mongoose.Schema({
  name: { type: String, required: true },
  rollNo: { type: String, required: true },
  universityRollNo: { type: String, required: true },
  branch: { type: String, required: true },
  classYear: { type: String, required: true },
  division: { type: String, required: true },
  batches: { type: String, required: true },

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
});

module.exports = mongoose.model("Register", RegisterSchema);
