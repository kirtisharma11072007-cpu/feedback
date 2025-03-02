import mongoose from 'mongoose';
import { commonOptionsSchema } from './Metadata.model.js';
const Schema = mongoose.Schema;

const infractionSchema = new Schema({
    student_id: {
        type: Schema.Types.ObjectId,
        ref: 'Registers',
        required: true
    },
    staff_id: {
        type: Schema.Types.ObjectId,
        ref: 'Registers',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    content: {
        type: String,
        required: true
    },
    severity: {
        type: String,
        enum: ['Low', 'Moderate', 'Major', 'Critical'],
        required: true
    },
    branch_id: {
        type: Schema.Types.ObjectId,
        ref: 'Branch',
        required: true
    },
    year_id: {
        type: Schema.Types.ObjectId,
        ref: 'Year',
        required: true
    },
    division_id: {
        type: Schema.Types.ObjectId,
        ref: 'Division',
        required: true
    },
    batch_id: {
        type: Schema.Types.ObjectId,
        ref: 'Batch',
        required: false
    }
});

infractionSchema.add(commonOptionsSchema);

const Infraction = mongoose.model('Infraction', infractionSchema);
export default Infraction;