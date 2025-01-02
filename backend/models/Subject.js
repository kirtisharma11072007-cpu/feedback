const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  compulsion: {
    type: Boolean,
    required: true,
    default: false 
  },
  name: {
    type: String,
    required: true
  },
  part: {
    type: String,
    required: true
  },
  subjects_abbr: {
    type: String,
    required: true
  }
});

const Subject = mongoose.model('Subject', subjectSchema);

module.exports = Subject;
