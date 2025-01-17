import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const batchSchema = new mongoose.Schema({
    name: { type: String, required: true },
    ...commonOptionsSchema.obj
});

const Batch = mongoose.model('Batch', batchSchema);

export default Batch;
