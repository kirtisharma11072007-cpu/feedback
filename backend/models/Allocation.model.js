import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const allocationSchema = new Schema({
    subject_id: { type: Schema.Types.ObjectId, ref: 'Subject' },
    subject_name: { type: String },
    register_ids: [{ type: Schema.Types.ObjectId, ref: 'Teacher' }],
    batch_id: { type: Schema.Types.ObjectId, ref: 'Batch' },
    branch_id: { type: Schema.Types.ObjectId, ref: 'Branch' },
    division_id: { type: Schema.Types.ObjectId, ref: 'Division' },
    year_id: { type: Schema.Types.ObjectId, ref: 'Year' },
    ...commonOptionsSchema.obj
});

const Allocation = mongoose.model('Allocation', allocationSchema);

export default Allocation;