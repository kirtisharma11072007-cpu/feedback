const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const allocationSchema = new Schema({
  subject_id: { type: Schema.Types.ObjectId, ref: 'Subject' },
  subject_name: { type: String },
  register_id: { type: Schema.Types.ObjectId, ref: 'Teacher' },
  batch_id: { type: Schema.Types.ObjectId, ref: 'Batch' },
  branch_id: { type: Schema.Types.ObjectId, ref: 'Branch' },
  division_id: { type: Schema.Types.ObjectId, ref: 'Division' },
  year_id: { type: Schema.Types.ObjectId, ref: 'Year' },
});

const Allocation = mongoose.model('Allocation', allocationSchema);
module.exports = Allocation;
