import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const yearSchema = new mongoose.Schema({
    name: { type: String, required: true },
    ...commonOptionsSchema.obj
});

const Year = mongoose.model('Year', yearSchema);

export default Year;