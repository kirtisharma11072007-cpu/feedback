import mongoose from 'mongoose';

const institutionSchema = new mongoose.Schema({
  college_name: {
    type: String,
    required: true
  },
  college_abbr: {
    type: String,
    required: true
  },
  college_address: {
    type: String,
    required: true
  }
});

const Institution = mongoose.model('Institution', institutionSchema);

export default Institution;
