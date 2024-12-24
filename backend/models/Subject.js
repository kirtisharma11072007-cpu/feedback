// models/Subject.js
const mongoose = require('mongoose');

const SubjectSchema = new mongoose.Schema({
  name: String,
  type: String,
  branch: String,
  year: String,
});

module.exports = mongoose.model('Subject', SubjectSchema);
