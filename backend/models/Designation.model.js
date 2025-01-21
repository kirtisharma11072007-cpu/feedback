import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const designationSchema = new mongoose.Schema({
    name: { type: String, required: true },
    ...commonOptionsSchema.obj
});

const Designation = mongoose.model('Designation', designationSchema);

export default Designation;
