const mongoose = require('mongoose');

const designationSchema = new mongoose.Schema({
    name: { type: String, required: true },
});

const Designation = mongoose.model('Designation', designationSchema);

export default Designation;