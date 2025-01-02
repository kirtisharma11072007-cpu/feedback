// Allocation.js (in models)
const mongoose = require('mongoose');

const allocationSchema = new mongoose.Schema({
    teacher_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Teacher', required: true },
    subject_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    subject_name: { type: String, required: true },
    register_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Register', required: true },
    batch_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Batch', required: true },
    branch_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
    division_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Division', required: true },
    year_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Year', required: true },
});

module.exports = mongoose.model('Allocation', allocationSchema);
 