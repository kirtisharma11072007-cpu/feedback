// models/Branch.js
const mongoose = require('mongoose');

const BranchSchema = new mongoose.Schema({
  name: String,
  subjects: Object,
});

module.exports = mongoose.model('Branch', BranchSchema);
