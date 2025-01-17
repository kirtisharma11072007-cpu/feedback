import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const BranchSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  ...commonOptionsSchema.obj
});

const Branch = mongoose.model('Branch', BranchSchema);

export default Branch;