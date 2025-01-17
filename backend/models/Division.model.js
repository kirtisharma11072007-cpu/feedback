import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';

const divisionSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },
    ...commonOptionsSchema.obj
});

const Division = mongoose.model('Division', divisionSchema);

export default Division;