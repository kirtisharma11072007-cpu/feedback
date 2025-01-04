const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  compulsion: {
    type: Boolean
  },
  name: {
    type: String,
    required: true
  },
  part: {
    type: String,
  },
  subjects_abbr: {
    type: String,
  }
});

const Subject = mongoose.model('Subject', subjectSchema);

module.exports = Subject;
